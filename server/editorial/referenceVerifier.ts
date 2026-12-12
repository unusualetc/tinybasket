import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';
import type { ArticleReference } from '../../src/lib/articlesData.ts';
import { isTrustedReferenceUrl } from './qualityControl.ts';

export type ReferenceFailureCategory =
  | 'internal_infrastructure_error'
  | 'transient_network_error'
  | 'broken_or_unavailable_url'
  | 'source_relevance_mismatch'
  | 'untrusted_or_unsafe_url';

export interface ReferenceCheckItemResult {
  url: string;
  organization: string;
  title: string;
  safeUrl: boolean;
  reachable: boolean;
  httpStatus?: number;
  topicAligned: boolean;
  verified: boolean;
  failureCategory?: ReferenceFailureCategory;
  retryCount?: number;
  pageTitle?: string;
  excerpt?: string;
  reason?: string;
}

export interface ExternalReferenceVerificationSummary {
  totalChecked: number;
  verifiedCount: number;
  failedCount: number;
  infrastructureErrorCount: number;
  transientErrorCount: number;
  hasInfrastructureError: boolean;
  allVerified: boolean;
  results: ReferenceCheckItemResult[];
  warnings: string[];
  failures: string[];
}

export interface ReferenceVerifierTestHooks {
  fetchFn?: (url: string, init?: RequestInit) => Promise<Response>;
  dnsLookupFn?: (hostname: string) => Promise<string[]>;
  httpsRequestFn?: typeof https.request;
  sleepFn?: (ms: number) => Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 3000;
const MAX_RESPONSE_BYTES = 256 * 1024;
const MAX_REDIRECTS = 2;
const MAX_TRANSIENT_OR_INFRA_RETRIES = 2;

export function isReferenceInfrastructureFailureText(text?: string | null): boolean {
  const msg = (text || '').trim();
  if (!msg) return false;
  return (
    /invalid ip address:\s*undefined/i.test(msg) ||
    /err_invalid_ip_address/i.test(msg) ||
    /err_internal_assertion/i.test(msg) ||
    /lookup.*(?:callback|array|signature|family|typeerror)/i.test(msg) ||
    /cannot read properties of undefined/i.test(msg) ||
    /internal_infrastructure_error/i.test(msg) ||
    /reference_verifier_infra_error/i.test(msg)
  );
}

export function classifyReferenceFetchFailure(params: {
  httpStatus?: number;
  reason?: string;
  isSafetyRejected?: boolean;
}): ReferenceFailureCategory {
  const reason = (params.reason || '').trim();
  if (params.isSafetyRejected) {
    return 'untrusted_or_unsafe_url';
  }
  if (isReferenceInfrastructureFailureText(reason)) {
    return 'internal_infrastructure_error';
  }
  if (
    /redirect keluar|ip privat|terlarang|guard keamanan|wajib menggunakan protokol https|domain referensi .* tidak berada|format .* tidak valid|kredensial tertanam|port non-standar/i.test(
      reason
    )
  ) {
    return 'untrusted_or_unsafe_url';
  }
  if (typeof params.httpStatus === 'number') {
    if (params.httpStatus === 429 || params.httpStatus >= 500) {
      return 'transient_network_error';
    }
    if (params.httpStatus >= 400 && params.httpStatus < 500) {
      return 'broken_or_unavailable_url';
    }
  }
  if (
    /\b(429|500|502|503|504)\b|timeout|timed out|aborted|aborterror|etimedout|econnreset|econnrefused|eai_again|esockettimedout|socket hang up|epipe|ehostunreach|enetunreach|fetch failed|gagal resolusi dns|tls/i.test(
      reason
    )
  ) {
    return 'transient_network_error';
  }
  return 'broken_or_unavailable_url';
}

/**
 * Node.js v20+/v24 `autoSelectFamily` calls custom `lookup(hostname, options, cb)` with
 * `options.all === true` and expects an array of `{ address, family }` entries instead of
 * `(err, address, family)`. Handles all three Node lookup invocation forms safely while
 * always pinning strictly to the already-validated public IP address.
 */
export function resolvePinnedDnsLookupCallback(
  pinnedIp: string,
  pinnedFamily: 4 | 6,
  _hostname: string,
  options: unknown,
  callback?: (...args: any[]) => void
): void {
  if (typeof options === 'function') {
    (options as (...args: any[]) => void)(null, pinnedIp, pinnedFamily);
    return;
  }
  if (typeof callback !== 'function') {
    return;
  }
  if (typeof options === 'object' && options !== null && (options as { all?: boolean }).all === true) {
    callback(null, [{ address: pinnedIp, family: pinnedFamily }]);
    return;
  }
  callback(null, pinnedIp, pinnedFamily);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;

  // Strip IPv4-mapped IPv6 prefix
  const v4Candidate = clean.startsWith('::ffff:') ? clean.slice(7) : clean;
  if (net.isIPv4(v4Candidate)) {
    const parts = v4Candidate.split('.').map((n) => Number(n));
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // Unique local
    if (clean.startsWith('fe80:') || clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // Link-local
    }
    return false;
  }

  return true;
}

export function validateExternalHttpsUrlBasic(
  rawUrl: string,
  label = 'URL'
): {
  safe: boolean;
  reason?: string;
  parsed?: URL;
} {
  let parsed: URL;
  try {
    parsed = new URL((rawUrl || '').trim());
  } catch {
    return { safe: false, reason: `Format ${label} tidak valid.` };
  }

  if (parsed.protocol !== 'https:') {
    return { safe: false, reason: `${label} wajib menggunakan protokol HTTPS.` };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: `${label} tidak boleh mengandung kredensial tertanam.` };
  }
  if (parsed.port && parsed.port !== '443') {
    return { safe: false, reason: `${label} tidak boleh memakai port non-standar.` };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    net.isIP(host) !== 0
  ) {
    return { safe: false, reason: `Hostname ${label} "${host}" ditolak oleh guard keamanan.` };
  }

  return { safe: true, parsed };
}

export function validateReferenceUrlSafety(rawUrl: string): {
  safe: boolean;
  reason?: string;
  parsed?: URL;
} {
  const basic = validateExternalHttpsUrlBasic(rawUrl, 'URL referensi');
  if (!basic.safe || !basic.parsed) {
    return basic;
  }

  const host = basic.parsed.hostname.toLowerCase();
  if (!isTrustedReferenceUrl(basic.parsed.toString())) {
    return {
      safe: false,
      reason: `Domain referensi "${host}" tidak berada dalam daftar institusi kesehatan resmi (WHO, IDAI, Kemenkes, AAP, NIH).`,
    };
  }

  return { safe: true, parsed: basic.parsed };
}

export interface PinnedHttpsResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  bodyText: string;
  finalUrl: string;
}

/**
 * Performs an HTTPS request pinned directly to verified public IP addresses
 * returned by `dns.lookup` (mitigating DNS-rebinding TOCTOU) with strict redirect
 * hop validation, TLS SNI servername preservation, and byte-size cap.
 */
export async function fetchHttpsWithPinnedDns(params: {
  initialUrl: string;
  method?: 'GET' | 'HEAD';
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  validateUrlFn?: (url: string) => { safe: boolean; parsed?: URL; reason?: string };
  dnsLookupFn?: (hostname: string) => Promise<string[]>;
  httpsRequestFn?: typeof https.request;
}): Promise<
  | { ok: true; response: PinnedHttpsResponse }
  | { ok: false; httpStatus?: number; reason: string; failureCategory?: ReferenceFailureCategory }
> {
  const {
    initialUrl,
    method = 'GET',
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxBytes = MAX_RESPONSE_BYTES,
    maxRedirects = MAX_REDIRECTS,
    validateUrlFn = (u) => validateExternalHttpsUrlBasic(u),
    dnsLookupFn,
    httpsRequestFn = https.request,
  } = params;

  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = validateUrlFn(currentUrl);
    if (!check.safe || !check.parsed) {
      const reason = check.reason || 'URL tidak aman.';
      return {
        ok: false,
        reason,
        failureCategory: classifyReferenceFetchFailure({ reason, isSafetyRejected: true }),
      };
    }

    let pinnedIp: string;
    let pinnedFamily: 4 | 6;
    try {
      const ips = dnsLookupFn
        ? await dnsLookupFn(check.parsed.hostname)
        : (await dns.lookup(check.parsed.hostname, { all: true })).map((a) => a.address);
      if (!ips || ips.length === 0 || ips.some((ip) => isPrivateOrReservedIp(ip))) {
        const reason = `Resolusi DNS domain "${check.parsed.hostname}" mengarah ke IP privat/terlarang.`;
        return {
          ok: false,
          reason,
          failureCategory: 'untrusted_or_unsafe_url',
        };
      }
      pinnedIp = ips[0];
      pinnedFamily = net.isIPv6(pinnedIp) ? 6 : 4;
    } catch (err: any) {
      const reason = `Gagal resolusi DNS untuk "${check.parsed.hostname}": ${err?.message || err}`;
      return {
        ok: false,
        reason,
        failureCategory: classifyReferenceFetchFailure({ reason }),
      };
    }

    const stepRes = await new Promise<
      | { kind: 'redirect'; status: number; location: string }
      | { kind: 'response'; status: number; headers: Record<string, string>; bodyText: string }
      | { kind: 'error'; reason: string; isInfra?: boolean }
    >((resolve) => {
      try {
        const req = httpsRequestFn(
          check.parsed!,
          {
            method,
            headers,
            timeout: timeoutMs,
            servername: check.parsed!.hostname,
            lookup: ((hostname: string, opts: unknown, cb?: (...args: any[]) => void) => {
              resolvePinnedDnsLookupCallback(pinnedIp, pinnedFamily, hostname, opts, cb);
            }) as any,
          },
          (res) => {
            const status = res.statusCode || 0;
            const flatHeaders: Record<string, string> = {};
            for (const [k, v] of Object.entries(res.headers)) {
              if (typeof v === 'string') flatHeaders[k.toLowerCase()] = v;
              else if (Array.isArray(v) && v.length > 0) flatHeaders[k.toLowerCase()] = v.join(', ');
            }

            if (status >= 300 && status < 400) {
              res.resume();
              resolve({
                kind: 'redirect',
                status,
                location: flatHeaders['location'] || '',
              });
              return;
            }

            if (method === 'HEAD') {
              res.resume();
              resolve({
                kind: 'response',
                status,
                headers: flatHeaders,
                bodyText: '',
              });
              return;
            }

            const chunks: Buffer[] = [];
            let total = 0;
            let finished = false;
            const finish = () => {
              if (finished) return;
              finished = true;
              const merged = Buffer.concat(chunks, total);
              resolve({
                kind: 'response',
                status,
                headers: flatHeaders,
                bodyText: merged.toString('utf8'),
              });
            };

            res.on('data', (chunk: Buffer) => {
              if (finished) return;
              const remaining = maxBytes - total;
              if (remaining <= 0) {
                res.destroy();
                finish();
                return;
              }
              const slice = chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
              chunks.push(slice);
              total += slice.length;
              if (total >= maxBytes) {
                res.destroy();
                finish();
              }
            });
            res.on('end', finish);
            res.on('close', finish);
            res.on('error', (err) => {
              if (!finished) {
                finished = true;
                const msg = err?.message || String(err);
                resolve({
                  kind: 'error',
                  reason: msg,
                  isInfra: isReferenceInfrastructureFailureText(msg),
                });
              }
            });
          }
        );

        req.on('timeout', () => {
          req.destroy();
          resolve({ kind: 'error', reason: `Timeout mengakses URL (>${Math.round(timeoutMs / 1000)}s).` });
        });
        req.on('error', (err: any) => {
          const codePart = err?.code ? `[${err.code}] ` : '';
          const msg = `${codePart}${err?.message || String(err)}`;
          resolve({
            kind: 'error',
            reason: msg,
            isInfra:
              isReferenceInfrastructureFailureText(msg) ||
              err?.code === 'ERR_INVALID_IP_ADDRESS' ||
              err instanceof TypeError,
          });
        });
        req.end();
      } catch (err: any) {
        const msg = err?.message || String(err);
        resolve({
          kind: 'error',
          reason: msg,
          isInfra: true,
        });
      }
    });

    if (stepRes.kind === 'error') {
      return {
        ok: false,
        reason: stepRes.reason,
        failureCategory: stepRes.isInfra
          ? 'internal_infrastructure_error'
          : classifyReferenceFetchFailure({ reason: stepRes.reason }),
      };
    }

    if (stepRes.kind === 'redirect') {
      if (!stepRes.location) {
        return {
          ok: false,
          httpStatus: stepRes.status,
          reason: 'Redirect tanpa header Location.',
          failureCategory: 'broken_or_unavailable_url',
        };
      }
      const nextUrl = new URL(stepRes.location, currentUrl).toString();
      const nextCheck = validateUrlFn(nextUrl);
      if (!nextCheck.safe) {
        return {
          ok: false,
          httpStatus: stepRes.status,
          reason: `Redirect keluar dari domain/protokol aman ditolak (${nextCheck.reason}).`,
          failureCategory: 'untrusted_or_unsafe_url',
        };
      }
      currentUrl = nextUrl;
      continue;
    }

    return {
      ok: true,
      response: {
        ok: stepRes.status >= 200 && stepRes.status < 300,
        status: stepRes.status,
        headers: stepRes.headers,
        bodyText: stepRes.bodyText,
        finalUrl: currentUrl,
      },
    };
  }

  return {
    ok: false,
    reason: 'Terlalu banyak redirect pada URL.',
    failureCategory: 'broken_or_unavailable_url',
  };
}

function extractSanitizedTitleAndText(rawHtmlOrText: string): {
  pageTitle: string;
  plainExcerpt: string;
} {
  const titleMatch = rawHtmlOrText.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch
    ? titleMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
    : '';

  const stripped = rawHtmlOrText
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    pageTitle,
    plainExcerpt: stripped.slice(0, 3000),
  };
}

function tokenizeIndonesianAndHealth(text: string): Set<string> {
  const stopWords = new Set([
    'yang', 'dan', 'atau', 'untuk', 'pada', 'dengan', 'dari', 'dalam', 'bayi', 'anak', 'bunda',
    'mpasi', 'the', 'and', 'for', 'with', 'from', 'page', 'home', 'article', 'artikel',
    'sehat', 'makan', 'makanan', 'usia', 'tahun', 'bulan', 'hari', 'harian', 'menu', 'rumah',
    'keluarga', 'lebih', 'dapat', 'bisa', 'secara', 'tentang', 'kesehatan', 'informasi',
    'panduan', 'tips', 'cara', 'resmi', 'official', 'health', 'information', 'guide',
    'guidelines', 'about', 'news', 'fact', 'sheet', 'detail', 'pages', 'english', 'indonesia',
    'indonesian', 'klinik', 'clinic', 'world', 'organization', 'ikatan', 'dokter', 'kecil',
    'tubuh', 'hanya', 'agar', 'karena', 'sebagai', 'oleh', 'serta', 'juga', 'saat', 'akan',
  ]);
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/[\s-]+/)
      .filter((t) => t.length >= 4 && !stopWords.has(t))
  );
}

const CLAIM_CONCEPT_PAIRS: Array<{ id: string; msRe: RegExp; refRe: RegExp }> = [
  {
    id: 'iron_anemia',
    msRe: /\b(zat besi|anemia|ferritin|hemoglobin|defisiensi besi|\bfe\b)\b/i,
    refRe: /\b(iron|anemia|anaemia|haemoglobin|hemoglobin|ferritin|zat besi)\b/i,
  },
  {
    id: 'complementary_feeding',
    msRe: /\b(mpasi|makanan pendamping|feeding rules|asi eksklusif|protein hewani)\b/i,
    refRe: /\b(complementary|infant.*feed|young child feeding|solid foods|mpasi|makanan pendamping|weaning)\b/i,
  },
  {
    id: 'choking_texture',
    msRe: /\b(tersedak|choking|gagging|tekstur|naik tekstur)\b/i,
    refRe: /\b(chok|gagging|texture|finger foods|puree|tersedak|tekstur)\b/i,
  },
  {
    id: 'honey_botulism',
    msRe: /\b(madu|botulisme|botulism)\b/i,
    refRe: /\b(honey|botulism|botulisme|spores|madu)\b/i,
  },
  {
    id: 'allergy',
    msRe: /\b(alergi|anafilaksis|alergen|reaksi alergi)\b/i,
    refRe: /\b(allerg|anaphylaxis|allergen|alergi)\b/i,
  },
  {
    id: 'stunting_growth',
    msRe: /\b(stunting|gizi buruk|kurva pertumbuhan|berat badan|gagal tumbuh)\b/i,
    refRe: /\b(stunting|malnutrition|growth|weight|undernutrition|wasting)\b/i,
  },
  {
    id: 'fish_dha_mercury',
    msRe: /\b(omega-?3|dha|epa|merkuri|ikan\s+laut|ikan\s+kembung|ikan\s+salmon|ikan\s+tuna|ikan\s+tongkol|ikan\s+teri|ikan\s+cakalang|ikan\s+tenggiri|ikan\s+kakap)\b/i,
    refRe: /\b(omega|dha|mercury|fish|seafood|merkuri|ikan)\b/i,
  },
  {
    id: 'sugar_salt',
    msRe: /\b(gula tambahan|natrium|garam|madu)\b/i,
    refRe: /\b(sugar|salt|sodium|added sugar|gula|garam|natrium)\b/i,
  },
];

function isSoft404Page(fetchedTitle: string, fetchedText: string): boolean {
  const cleanBody = (fetchedText || '').trim();
  if (cleanBody.length < 40) return true;
  return /\b(404\s+not\s+found|page\s+not\s+found|halaman\s+tidak\s+ditemukan)\b/i.test(
    `${fetchedTitle} ${cleanBody.slice(0, 300)}`
  );
}

function checkTopicAlignment(
  manuscriptText: string,
  referenceTitle: string,
  url: string,
  fetchedTitle: string,
  fetchedText: string,
  liveContentChecked = false
): boolean {
  const lowerMs = (manuscriptText || '').toLowerCase();
  const substantiveRefText = liveContentChecked
    ? `${fetchedTitle} ${fetchedText}`
    : `${referenceTitle} ${url} ${fetchedTitle} ${fetchedText}`;
  const lowerRef = `${referenceTitle} ${url} ${fetchedTitle} ${fetchedText}`.toLowerCase();

  // If live content was fetched, ensure it isn't a thin/soft-404 error page
  if (liveContentChecked && isSoft404Page(fetchedTitle, fetchedText)) {
    return false;
  }

  const matchedMsConcepts = CLAIM_CONCEPT_PAIRS.filter((pair) => pair.msRe.test(lowerMs));
  const msTokens = tokenizeIndonesianAndHealth(manuscriptText);
  const refTokens = tokenizeIndonesianAndHealth(substantiveRefText);

  let overlap = 0;
  for (const tok of msTokens) {
    if (refTokens.has(tok)) overlap++;
  }

  if (matchedMsConcepts.length > 0) {
    const conceptSupported = matchedMsConcepts.some((pair) =>
      pair.refRe.test(liveContentChecked ? `${fetchedTitle} ${fetchedText}` : lowerRef)
    );
    if (conceptSupported) return true;
    // If specific claims exist, a generic homepage with < 2 substantive overlapping tokens MUST NOT pass
    return overlap >= 2;
  }

  if (msTokens.size === 0) return true;
  return overlap >= 2;
}

async function readResponseWithCap(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) {
    const txt = await res.text();
    return txt.slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        const remaining = maxBytes - total;
        if (remaining <= 0) break;
        chunks.push(value.byteLength > remaining ? value.subarray(0, remaining) : value);
        total += Math.min(value.byteLength, remaining);
        if (total >= maxBytes) break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const ch of chunks) {
    merged.set(ch, offset);
    offset += ch.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

async function fetchSafeTrustedPageAttempt(
  initialUrl: string,
  opts?: { timeoutMs?: number; maxBytes?: number; _testHooks?: ReferenceVerifierTestHooks }
): Promise<{
  ok: boolean;
  httpStatus?: number;
  pageTitle?: string;
  plainExcerpt?: string;
  failureCategory?: ReferenceFailureCategory;
  reason?: string;
}> {
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = opts?.maxBytes ?? MAX_RESPONSE_BYTES;

  // Use pinned-DNS HTTPS request in production (prevents DNS rebinding TOCTOU)
  if (!opts?._testHooks?.fetchFn) {
    try {
      const pinnedRes = await fetchHttpsWithPinnedDns({
        initialUrl,
        method: 'GET',
        headers: {
          'User-Agent': 'SobatBundaEditorialVerifier/1.0',
          Accept: 'text/html, text/plain, application/xhtml+xml;q=0.9',
        },
        timeoutMs,
        maxBytes,
        maxRedirects: MAX_REDIRECTS,
        validateUrlFn: validateReferenceUrlSafety,
        dnsLookupFn: opts?._testHooks?.dnsLookupFn,
        httpsRequestFn: opts?._testHooks?.httpsRequestFn,
      });

      if (!pinnedRes.ok) {
        return {
          ok: false,
          httpStatus: pinnedRes.httpStatus,
          reason: pinnedRes.reason,
          failureCategory:
            pinnedRes.failureCategory ||
            classifyReferenceFetchFailure({
              httpStatus: pinnedRes.httpStatus,
              reason: pinnedRes.reason,
            }),
        };
      }

      const { response } = pinnedRes;
      if (!response.ok) {
        const reason = `Referensi mengembalikan HTTP ${response.status}.`;
        return {
          ok: false,
          httpStatus: response.status,
          reason,
          failureCategory: classifyReferenceFetchFailure({
            httpStatus: response.status,
            reason,
          }),
        };
      }

      const contentType = (response.headers['content-type'] || '').toLowerCase();
      if (
        contentType &&
        !contentType.includes('text/html') &&
        !contentType.includes('text/plain') &&
        !contentType.includes('application/xhtml+xml')
      ) {
        return {
          ok: false,
          httpStatus: response.status,
          reason: `Tipe konten referensi tidak didukung (${contentType}).`,
          failureCategory: 'broken_or_unavailable_url',
        };
      }

      const { pageTitle, plainExcerpt } = extractSanitizedTitleAndText(response.bodyText);
      return {
        ok: true,
        httpStatus: response.status,
        pageTitle,
        plainExcerpt,
      };
    } catch (err: any) {
      const reason = err?.message || String(err);
      return {
        ok: false,
        reason,
        failureCategory:
          err instanceof TypeError || err instanceof RangeError || err instanceof ReferenceError
            ? 'internal_infrastructure_error'
            : classifyReferenceFetchFailure({ reason }),
      };
    }
  }

  // Test hook path for deterministic fetch mocks
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const safety = validateReferenceUrlSafety(currentUrl);
    if (!safety.safe || !safety.parsed) {
      return {
        ok: false,
        reason: safety.reason,
        failureCategory: 'untrusted_or_unsafe_url',
      };
    }

    if (opts?._testHooks?.dnsLookupFn) {
      try {
        const ips = await opts._testHooks.dnsLookupFn(safety.parsed.hostname);
        if (!ips || ips.length === 0 || ips.some((ip) => isPrivateOrReservedIp(ip))) {
          return {
            ok: false,
            reason: `Resolusi DNS domain "${safety.parsed.hostname}" mengarah ke IP privat/terlarang.`,
            failureCategory: 'untrusted_or_unsafe_url',
          };
        }
      } catch (err: any) {
        const reason = `Gagal resolusi DNS untuk "${safety.parsed.hostname}": ${err?.message || err}`;
        return {
          ok: false,
          reason,
          failureCategory: classifyReferenceFetchFailure({ reason }),
        };
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await opts._testHooks.fetchFn(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'SobatBundaEditorialVerifier/1.0',
          Accept: 'text/html, text/plain, application/xhtml+xml;q=0.9',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return {
            ok: false,
            httpStatus: res.status,
            reason: 'Redirect tanpa header Location.',
            failureCategory: 'broken_or_unavailable_url',
          };
        }
        const resolvedRedirect = new URL(location, currentUrl).toString();
        const redirectCheck = validateReferenceUrlSafety(resolvedRedirect);
        if (!redirectCheck.safe) {
          return {
            ok: false,
            httpStatus: res.status,
            reason: `Redirect keluar dari domain tepercaya ditolak (${redirectCheck.reason}).`,
            failureCategory: 'untrusted_or_unsafe_url',
          };
        }
        currentUrl = resolvedRedirect;
        continue;
      }

      if (!res.ok) {
        const reason = `Referensi mengembalikan HTTP ${res.status}.`;
        return {
          ok: false,
          httpStatus: res.status,
          reason,
          failureCategory: classifyReferenceFetchFailure({
            httpStatus: res.status,
            reason,
          }),
        };
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (
        contentType &&
        !contentType.includes('text/html') &&
        !contentType.includes('text/plain') &&
        !contentType.includes('application/xhtml+xml')
      ) {
        return {
          ok: false,
          httpStatus: res.status,
          reason: `Tipe konten referensi tidak didukung (${contentType}).`,
          failureCategory: 'broken_or_unavailable_url',
        };
      }

      const rawText = await readResponseWithCap(res, maxBytes);
      const { pageTitle, plainExcerpt } = extractSanitizedTitleAndText(rawText);
      return {
        ok: true,
        httpStatus: res.status,
        pageTitle,
        plainExcerpt,
      };
    } catch (err: any) {
      const reason =
        err?.name === 'AbortError'
          ? 'Timeout mengakses sumber referensi (>3s).'
          : err?.message || String(err);
      return {
        ok: false,
        reason,
        failureCategory:
          err instanceof TypeError && isReferenceInfrastructureFailureText(reason)
            ? 'internal_infrastructure_error'
            : classifyReferenceFetchFailure({ reason }),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    reason: 'Terlalu banyak redirect pada URL referensi.',
    failureCategory: 'broken_or_unavailable_url',
  };
}

function defaultVerifierSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchSafeTrustedPage(
  initialUrl: string,
  opts?: { timeoutMs?: number; maxBytes?: number; _testHooks?: ReferenceVerifierTestHooks }
): Promise<{
  ok: boolean;
  httpStatus?: number;
  pageTitle?: string;
  plainExcerpt?: string;
  failureCategory?: ReferenceFailureCategory;
  retryCount: number;
  reason?: string;
}> {
  const sleep = opts?._testHooks?.sleepFn || defaultVerifierSleep;
  let lastAttempt = await fetchSafeTrustedPageAttempt(initialUrl, opts);
  let retryCount = 0;

  while (
    !lastAttempt.ok &&
    retryCount < MAX_TRANSIENT_OR_INFRA_RETRIES &&
    (lastAttempt.failureCategory === 'internal_infrastructure_error' ||
      lastAttempt.failureCategory === 'transient_network_error')
  ) {
    retryCount++;
    await sleep(retryCount * 120);
    lastAttempt = await fetchSafeTrustedPageAttempt(initialUrl, opts);
  }

  return {
    ...lastAttempt,
    retryCount,
  };
}

/**
 * SSRF-safe server-side external reference verifier:
 * - Only HTTPS URLs in `TRUSTED_REFERENCE_DOMAINS`
 * - Private/loopback/link-local IP, DNS-rebinding & unsafe redirect blocking
 * - Timeout & byte-size capped retrieval
 * - Classifies failures into internal_infrastructure_error, transient_network_error,
 *   broken_or_unavailable_url, source_relevance_mismatch, and untrusted_or_unsafe_url
 * - Verifies HTTP 2xx + substantive claim relevance against manuscript health claims
 * - Strictly isolates fetched page text from AI instruction contexts (never passed as system prompt)
 */
export async function verifyExternalReferencesSafely(params: {
  references: ArticleReference[];
  manuscriptText: string;
  skipLiveFetch?: boolean;
  timeoutMs?: number;
  _testHooks?: ReferenceVerifierTestHooks;
}): Promise<ExternalReferenceVerificationSummary> {
  const { references, manuscriptText, skipLiveFetch = false, timeoutMs, _testHooks } = params;
  const results: ReferenceCheckItemResult[] = [];
  const warnings: string[] = [];
  const failures: string[] = [];

  for (const ref of references || []) {
    const url = (ref.url || '').trim();
    const safety = validateReferenceUrlSafety(url);
    if (!safety.safe) {
      results.push({
        url,
        organization: ref.organization || '',
        title: ref.title || '',
        safeUrl: false,
        reachable: false,
        topicAligned: false,
        verified: false,
        failureCategory: 'untrusted_or_unsafe_url',
        reason: safety.reason,
      });
      failures.push(`Referensi "${url}" ditolak: ${safety.reason}`);
      continue;
    }

    if (skipLiveFetch) {
      const topicAligned = checkTopicAlignment(manuscriptText, ref.title, url, '', '', false);
      results.push({
        url,
        organization: ref.organization || '',
        title: ref.title || '',
        safeUrl: true,
        reachable: true,
        topicAligned,
        verified: topicAligned,
        ...(topicAligned ? {} : { failureCategory: 'source_relevance_mismatch' as const }),
        reason: topicAligned
          ? 'Allowlist domain & topik klaim terverifikasi (dry-run tanpa live fetch).'
          : 'Judul/URL referensi tidak mendukung klaim topik pada naskah.',
      });
      if (!topicAligned) {
        failures.push(`Referensi "${ref.title}" (${url}) tidak relevan dengan isi naskah.`);
      }
      continue;
    }

    const fetched = await fetchSafeTrustedPage(url, { timeoutMs, _testHooks });
    if (!fetched.ok) {
      const failureCategory: ReferenceFailureCategory =
        fetched.failureCategory ||
        classifyReferenceFetchFailure({
          httpStatus: fetched.httpStatus,
          reason: fetched.reason,
        });

      results.push({
        url,
        organization: ref.organization || '',
        title: ref.title || '',
        safeUrl: failureCategory !== 'untrusted_or_unsafe_url',
        reachable: false,
        httpStatus: fetched.httpStatus,
        topicAligned: false,
        verified: false,
        failureCategory,
        retryCount: fetched.retryCount,
        reason: fetched.reason,
      });

      if (failureCategory === 'untrusted_or_unsafe_url') {
        failures.push(`Referensi "${url}" ditolak guard keamanan: ${fetched.reason}`);
      } else if (failureCategory === 'internal_infrastructure_error') {
        warnings.push(
          `[internal_infrastructure_error] Verifier internal gagal mengakses "${url}" setelah ${fetched.retryCount}x retry: ${fetched.reason}`
        );
      } else if (failureCategory === 'transient_network_error') {
        warnings.push(
          `[transient_network_error] Gangguan jaringan/server sementara pada "${url}" setelah ${fetched.retryCount}x retry: ${fetched.reason}`
        );
      } else {
        warnings.push(`Referensi "${url}" gagal diverifikasi live: ${fetched.reason}`);
      }
      continue;
    }

    const soft404 = isSoft404Page(fetched.pageTitle || '', fetched.plainExcerpt || '');
    const topicAligned = !soft404
      ? checkTopicAlignment(
          manuscriptText,
          ref.title,
          url,
          fetched.pageTitle || '',
          fetched.plainExcerpt || '',
          true
        )
      : false;
    const verified = fetched.ok && topicAligned;
    const itemCategory: ReferenceFailureCategory | undefined = verified
      ? undefined
      : soft404
      ? 'broken_or_unavailable_url'
      : 'source_relevance_mismatch';

    results.push({
      url,
      organization: ref.organization || '',
      title: ref.title || '',
      safeUrl: true,
      reachable: !soft404,
      httpStatus: fetched.httpStatus,
      topicAligned,
      verified,
      ...(itemCategory ? { failureCategory: itemCategory } : {}),
      ...(fetched.retryCount > 0 ? { retryCount: fetched.retryCount } : {}),
      pageTitle: fetched.pageTitle,
      excerpt: fetched.plainExcerpt?.slice(0, 300),
      reason: verified
        ? undefined
        : soft404
        ? 'Halaman referensi mengembalikan konten kosong atau halaman 404 (soft-404).'
        : 'Halaman referensi berhasil diakses tetapi kontennya tidak mendukung klaim topik naskah secara substantif.',
    });

    if (!verified) {
      if (soft404) {
        warnings.push(`Referensi "${url}" (${fetched.pageTitle || ref.title}) tidak memiliki isi artikel yang valid (soft-404).`);
      } else {
        failures.push(
          `Konten halaman referensi "${url}" (${fetched.pageTitle || ref.title}) tidak mendukung klaim pada naskah secara substantif.`
        );
      }
    }
  }

  const verifiedCount = results.filter((r) => r.verified).length;
  const failedCount = results.length - verifiedCount;
  const infrastructureErrorCount = results.filter(
    (r) => r.failureCategory === 'internal_infrastructure_error'
  ).length;
  const transientErrorCount = results.filter(
    (r) => r.failureCategory === 'transient_network_error'
  ).length;

  return {
    totalChecked: results.length,
    verifiedCount,
    failedCount,
    infrastructureErrorCount,
    transientErrorCount,
    hasInfrastructureError: infrastructureErrorCount > 0,
    allVerified: results.length > 0 && failedCount === 0,
    results,
    warnings,
    failures,
  };
}

export interface CuratedReferenceEntry extends ArticleReference {
  topicTags: string[];
}

/**
 * Closed pool of real, clinically verified authoritative URLs already used across SobatBunda's
 * medical/nutrition articles (zero fabricated URLs).
 */
export const CURATED_AUTHORITATIVE_REFERENCES: readonly CuratedReferenceEntry[] = [
  {
    organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
    title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
    url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
    topicTags: ['mpasi', 'makanan pendamping', 'protein hewani', 'tekstur', 'jadwal', 'bayi', 'feeding rules', 'ikan laut', 'ikan kembung', 'ikan teri', 'teri nasi', 'ikan gabus', 'omega-3', 'dha'],
  },
  {
    organization: 'World Health Organization (WHO)',
    title: 'Infant and Young Child Feeding',
    url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
    topicTags: ['mpasi', 'complementary feeding', 'infant', 'protein', 'iron', 'zat besi', 'bayi', 'nutrisi', 'ikan laut', 'seafood', 'omega-3', 'dha', 'merkuri'],
  },
  {
    organization: 'World Health Organization (WHO)',
    title: 'Guideline for Complementary Feeding of Infants and Young Children 6–23 Months of Age',
    url: 'https://www.who.int/publications/i/item/9789240081864',
    topicTags: ['complementary feeding', 'mpasi', 'protein hewani', 'stunting', 'gizi', 'zat besi', 'bayi', 'ikan laut', 'ikan', 'dha'],
  },
  {
    organization: 'World Health Organization (WHO)',
    title: 'Anaemia Fact Sheet',
    url: 'https://www.who.int/news-room/fact-sheets/detail/anaemia',
    topicTags: ['zat besi', 'anemia', 'iron', 'hemoglobin', 'ferritin', 'hati ayam', 'daging'],
  },
  {
    organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
    title: 'Gerakan Tutup Mulut (GTM) pada Batita',
    url: 'https://www.idai.or.id/artikel/klinik/asi/gerakan-tutup-mulut-gtm-pada-batita',
    topicTags: ['gtm', 'gerakan tutup mulut', 'feeding rules', 'nafsu makan', 'susah makan', 'batita'],
  },
  {
    organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
    title: 'Pilih-pilih Makanan (Picky Eater)',
    url: 'https://www.idai.or.id/artikel/seputar-kesehatan-anak/pilih-pilih-makanan',
    topicTags: ['picky eater', 'pilih makanan', 'variasi', 'gtm', 'tekstur', 'responsive feeding'],
  },
  {
    organization: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Tastes and Textures — Infant and Toddler Nutrition',
    url: 'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/tastes-and-textures.html',
    topicTags: ['tekstur', 'naik tekstur', 'tersedak', 'choking', 'finger food', 'renyah', 'genggam'],
  },
  {
    organization: 'American Academy of Pediatrics (HealthyChildren.org)',
    title: 'Starting Solid Foods',
    url: 'https://www.healthychildren.org/English/ages-stages/baby/feeding-nutrition/Pages/Starting-Solid-Foods.aspx',
    topicTags: ['mpasi pertama', '6 bulan', 'alergi', 'alergen', 'madu', 'botulisme', 'tersedak', 'garam', 'gula', 'ikan laut', 'seafood', 'merkuri'],
  },
  {
    organization: 'UNICEF',
    title: 'Early Childhood Nutrition',
    url: 'https://www.unicef.org/nutrition/early-childhood-nutrition',
    topicTags: ['stunting', 'pertumbuhan', 'gizi', 'nutrisi', 'zat besi', 'protein', 'bb booster'],
  },
] as const;

export function selectCuratedReplacementReferences(params: {
  manuscriptText: string;
  excludeUrls?: string[];
  maxCount?: number;
}): ArticleReference[] {
  const { manuscriptText, excludeUrls = [], maxCount = 2 } = params;
  const lowerText = (manuscriptText || '').toLowerCase();
  const excluded = new Set(excludeUrls.map((u) => u.trim().toLowerCase()));

  const scored = CURATED_AUTHORITATIVE_REFERENCES.filter(
    (entry) => !excluded.has(entry.url.toLowerCase())
  )
    .map((entry) => {
      let score = 0;
      for (const tag of entry.topicTags) {
        if (lowerText.includes(tag)) score += 2;
      }
      if (entry.url.includes('idai.or.id/artikel/klinik/asi/pemberian-makanan')) score += 1;
      if (entry.url.includes('who.int/news-room/fact-sheets/detail/infant')) score += 1;
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, maxCount).map(({ entry }) => ({
    title: entry.title,
    organization: entry.organization,
    url: entry.url,
  }));
}

export interface ReadOnlyVerifierDiagnosticResult {
  readOnly: true;
  mutatedAnyRecord: false;
  nodeVersion: string;
  checkedAtIso: string;
  dnsLookupContract: {
    allTrueValid: boolean;
    allFalseValid: boolean;
  };
  ssrfGuardActive: boolean;
  verifierSummary: ExternalReferenceVerificationSummary;
  healthy: boolean;
}

/**
 * Zero-mutation production diagnostic for verifying DNS lookup callback compatibility,
 * SSRF guards, and live WHO/IDAI reference verification without altering Notion, KV, or articles.
 */
export async function runReadOnlyReferenceVerifierDiagnostic(options?: {
  references?: ArticleReference[];
  manuscriptText?: string;
  timeoutMs?: number;
  _testHooks?: ReferenceVerifierTestHooks;
}): Promise<ReadOnlyVerifierDiagnosticResult> {
  let allTrueValid = false;
  resolvePinnedDnsLookupCallback(
    '104.18.12.34',
    4,
    'www.idai.or.id',
    { all: true },
    (err: unknown, addresses: unknown) => {
      allTrueValid =
        err === null &&
        Array.isArray(addresses) &&
        addresses.length === 1 &&
        addresses[0]?.address === '104.18.12.34' &&
        addresses[0]?.family === 4;
    }
  );

  let allFalseValid = false;
  resolvePinnedDnsLookupCallback(
    '104.18.12.34',
    4,
    'www.idai.or.id',
    { all: false },
    (err: unknown, address: unknown, family: unknown) => {
      allFalseValid = err === null && address === '104.18.12.34' && family === 4;
    }
  );

  const ssrfGuardActive =
    isPrivateOrReservedIp('127.0.0.1') &&
    isPrivateOrReservedIp('169.254.169.254') &&
    !validateReferenceUrlSafety('http://127.0.0.1/internal').safe &&
    !validateReferenceUrlSafety('https://untrusted.example/mpasi').safe &&
    validateReferenceUrlSafety(
      'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding'
    ).safe;

  const targetRefs: ArticleReference[] =
    options?.references && options.references.length > 0
      ? options.references
      : [
          {
            organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
            title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
            url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
          },
          {
            organization: 'World Health Organization (WHO)',
            title: 'Infant and Young Child Feeding',
            url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
          },
        ];

  const manuscriptText =
    options?.manuscriptText ||
    'Manfaat protein hewani, zat besi, dan asam lemak esensial untuk MPASI bayi penambah berat badan sesuai pedoman resmi IDAI dan WHO.';

  const verifierSummary = await verifyExternalReferencesSafely({
    references: targetRefs,
    manuscriptText,
    timeoutMs: options?.timeoutMs ?? 5000,
    _testHooks: options?._testHooks,
  });

  const healthy =
    allTrueValid &&
    allFalseValid &&
    ssrfGuardActive &&
    !verifierSummary.hasInfrastructureError &&
    verifierSummary.verifiedCount > 0;

  return {
    readOnly: true,
    mutatedAnyRecord: false,
    nodeVersion: process.version,
    checkedAtIso: new Date().toISOString(),
    dnsLookupContract: {
      allTrueValid,
      allFalseValid,
    },
    ssrfGuardActive,
    verifierSummary,
    healthy,
  };
}


