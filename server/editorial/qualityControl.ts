import type {
  Article,
  ArticleReference,
  EditorialQCStatus,
  EditorialStatus,
  MedicalRiskLevel,
} from '../../src/lib/articlesData.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';
import {
  auditCatalogProductTerminology,
  type InternalLinkValidationResult,
} from './internalLinkRegistry.ts';
import type { ExternalReferenceVerificationSummary } from './referenceVerifier.ts';

export interface QualityControlResult {
  passed: boolean;
  saveAsStatus: 'Published' | 'Draft';
  wordCount: number;
  h2Count: number;
  h3Count: number;
  internalLinksCount: number;
  externalLinksCount: number;
  trustedReferencesCount: number;
  requiresMedicalReview: boolean;
  failures: string[];
  warnings: string[];
  sanitizedContentHtml: string;
}

export interface PediatricSafetyAssessment {
  level: MedicalRiskLevel;
  requiresMedicalHold: boolean;
  requiresEditorialReview: boolean;
  reasons: string[];
  matchedRules: string[];
}

export interface HybridEditorialQCOutput {
  qc: QualityControlResult;
  medicalRisk: PediatricSafetyAssessment;
  targetEditorialStatus: EditorialStatus;
  qcStatus: EditorialQCStatus;
  reviewNotes: string[];
  autoPublishEligible: boolean;
  hasReferenceInfraError?: boolean;
}

const BANNED_AI_CLICHES = [
  'di era modern ini',
  'di era digital',
  'dalam era modern',
  'tahukah bunda',
  'tahukah mama',
  'tahukah anda',
  'tidak dapat dipungkiri',
  'tak dapat dipungkiri',
  'dalam dunia yang serba cepat',
  'sebagai kesimpulan akhir',
  'akhir kata semoga artikel ini bermanfaat',
  'mari kita simak bersama-sama',
];

const BANNED_FABRICATED_EXPERIENCE = [
  'pengalaman pribadi saya',
  'waktu anak saya dulu',
  'kisah nyata bunda',
  'menurut testimoni',
  'survei internal kami membuktikan',
  'uji klinis produk kami membuktikan',
];

const EXCESSIVE_PROMO_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern:
      /\b(buruan\s+checkout|wajib\s+beli\s+sekarang|klik\s+beli\s+sekarang|promo\s+terbatas\s+hari\s+ini|diskon\s+gila|harga\s+termurah\s+se-?indonesia|produk\s+terbaik\s+nomor\s*1)\b/i,
    reason: 'Artikel bernada promosi/hard-selling berlebihan yang tidak selaras dengan gaya editorial edukatif SobatBunda.',
  },
];

const UNVERIFIED_MEDICAL_PATTERNS: Array<{ id: string; pattern: RegExp; reason: string }> = [
  {
    id: 'therapeutic_cure_claim',
    pattern:
      /\b(menyembuhkan|mengobati|obat\s+ampuh|dijamin\s+sembuh|menghilangkan\s+stunting|menyembuhkan\s+stunting|menyembuhkan\s+alergi|mengatasi\s+penyakit)\b/i,
    reason: 'Mengandung klaim penyembuhan/medis absolut yang belum terverifikasi secara klinis.',
  },
  {
    id: 'absolute_guarantee_claim',
    pattern:
      /\b(terbukti\s+100%|menjamin\s+berat\s+badan\s+naik|pasti\s+bebas\s+alergi|menggantikan\s+asi)\b/i,
    reason: 'Mengandung klaim efektivitas mutlak atau bertentangan dengan pedoman ASI/MPASI.',
  },
  {
    id: 'diagnostic_or_dosing_claim',
    pattern:
      /\b(anti\s*autisme|mencegah\s+kanker\s+pada\s+bayi|dosis\s+obat|resep\s+antibiotik|resep\s+suplemen|dosis\s+suplemen|dosis\s+vitamin|tetes\s+per\s+hari|\d+\s*(?:mg|ml)\s*\/\s*(?:kg|hari)|(?:jamu|ramuan(?:\s+(?:herbal|tradisional|alami))?)(?:\s+[a-z0-9-]+){0,4}\s+(?:untuk\s+)?bayi)\b/i,
    reason: 'Menyebut indikasi diagnostik, farmakologis, ramuan herbal bayi, atau dosis suplemen medis yang wajib ditinjau tenaga kesehatan.',
  },
  {
    id: 'raw_or_high_mercury_food',
    pattern:
      /\b(telur\s+mentah|telur\s+setengah\s+matang|daging\s+mentah|susu\s+mentah|unpasteurized|ikan\s+hiu|ikan\s+marlin|makarel\s+raja)\b/i,
    reason: 'Menyebut bahan pangan berisiko kontaminasi bakteri/merkuri tinggi pada bayi tanpa tinjauan keselamatan.',
  },
  {
    id: 'unsafe_sweetener_salt_or_milk_under_12m',
    pattern:
      /\b(susu\s+kental\s+manis|krimer\s+kental\s+manis|tambahkan\s+msg\s+untuk\s+bayi|susu\s+uht\s+untuk\s+bayi\s+(?:6|7|8|9|10|11)\s+bulan|susu\s+kambing\s+pengganti\s+asi|tes\s+alergi\s+di\s+rumah)\b/i,
    reason: 'Menyebut pemanis, susu non-bayi/pengganti ASI, atau uji alergi rumahan yang berisiko bagi bayi.',
  },
];

export const TRUSTED_REFERENCE_DOMAINS = [
  'who.int',
  'idai.or.id',
  'kemkes.go.id',
  'ayosehat.kemkes.go.id',
  'gizikia.kemkes.go.id',
  'bpom.go.id',
  'nih.gov',
  'ncbi.nlm.nih.gov',
  'pubmed.ncbi.nlm.nih.gov',
  'pmc.ncbi.nlm.nih.gov',
  'medlineplus.gov',
  'aap.org',
  'healthychildren.org',
  'unicef.org',
  'cdc.gov',
  'nhs.uk',
  'fao.org',
  'sciencedirect.com',
  'thelancet.com',
  'nejm.org',
];

export function isTrustedReferenceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_REFERENCE_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeEditorialHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*["']\s*(?:javascript|data|vbscript):[^"']*["']/gi, 'href="#"');
}

/**
 * Counts words in the article body excluding metadata and the references section.
 */
export function countEditorialBodyWords(contentHtml: string): number {
  const withoutRefs = contentHtml.replace(
    /<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>[\s\S]*?<\/section>/gi,
    ' '
  );
  const plainText = withoutRefs
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plainText) return 0;
  return plainText.split(' ').filter((w) => /[a-zA-Z0-9\u00C0-\u024F]/.test(w)).length;
}

function titleTokenSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function calcJaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const item of a) if (b.has(item)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Deterministic pediatric safety gate for both human-written and AI-generated MPASI content.
 * - Flags honey < 12 months, choking hazards without safe prep guidance, added sugar/excess salt < 12m,
 *   raw/undercooked proteins, high-mercury fish, allergy/stunting cure claims, and supplement dosing.
 * - Gemini self-assessment can ONLY escalate risk (to Medical Hold / Review), NEVER clear deterministic triggers.
 */
export function assessPediatricMedicalRisk(params: {
  title: string;
  excerpt: string;
  contentHtml: string;
  category?: string;
  references: ArticleReference[];
  aiRiskAssessment?: {
    level?: MedicalRiskLevel;
    reasons?: string[];
  };
  referenceVerification?: ExternalReferenceVerificationSummary;
}): PediatricSafetyAssessment {
  const {
    title,
    excerpt,
    contentHtml,
    category,
    references,
    aiRiskAssessment,
    referenceVerification,
  } = params;

  const plainBody = contentHtml
    .replace(/<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>[\s\S]*?<\/section>/gi, ' ')
    .replace(/<\/(?:p|li|h[1-6]|blockquote|aside|div|tr)>/gi, '. ')
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lowerAll = `${title}. ${excerpt}. ${plainBody}`.toLowerCase();
  const clauseSegments = lowerAll
    .split(/[.!?\n;•]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const RAW_OR_HIGH_MERCURY_AVOIDANCE_RE =
    /\b(hindari|menghindari|dihindari|jangan\s+(?:beri|berikan|diberikan|konsumsi|sajikan|pilih|pakai|gunakan)|dilarang|tidak\s+(?:boleh|dianjurkan|disarankan|aman|direkomendasikan)|bukan\s+untuk\s+bayi|pantang|waspadai|waspada|risiko\s+(?:merkuri|bakteri|kontaminasi|infeksi)|tinggi\s+merkuri|kadar\s+merkuri\s+tinggi|mengandung\s+merkuri\s+tinggi|masak\s+hingga\s+matang|harus\s+matang\s+sempurna|pastikan\s+matang\s+sempurna)\b/i;

  const reasons: string[] = [];
  const matchedRules: string[] = [];
  let level: MedicalRiskLevel = 'Low';
  let requiresMedicalHold = false;
  let requiresEditorialReview = false;

  // 1. Therapeutic / diagnostic / raw / unsafe food patterns
  for (const rule of UNVERIFIED_MEDICAL_PATTERNS) {
    if (rule.id === 'raw_or_high_mercury_food') {
      const hasUnwarnedUnsafeClause = clauseSegments.some(
        (clause) => rule.pattern.test(clause) && !RAW_OR_HIGH_MERCURY_AVOIDANCE_RE.test(clause)
      );
      if (hasUnwarnedUnsafeClause) {
        matchedRules.push(rule.id);
        reasons.push(rule.reason);
        requiresMedicalHold = true;
        level = 'High';
      }
      continue;
    }
    if (rule.pattern.test(lowerAll)) {
      matchedRules.push(rule.id);
      reasons.push(rule.reason);
      requiresMedicalHold = true;
      level = 'High';
    }
  }

  // 2. Botulism check: Honey recommended for infants < 12 months (or ambiguous infant context)
  if (/\bmadu\b/i.test(lowerAll)) {
    const mentionsInfant = /\b(6\s*bulan|7\s*bulan|8\s*bulan|9\s*bulan|10\s*bulan|11\s*bulan|di\s*bawah\s*1\s*tahun|bayi\s*baru\s*mpasi|<\s*12\s*bulan)\b/i.test(
      lowerAll
    );
    const hasExplicitProhibition = /\b(jangan\s+berikan\s+madu|hindari\s+madu|dilarang\s+memberikan\s+madu|tidak\s+boleh\s+diberikan\s+madu|risiko\s+botulisme|setelah\s+(usia\s+)?(1\s*tahun|12\s*bulan))\b/i.test(
      lowerAll
    );
    if (mentionsInfant && !hasExplicitProhibition) {
      matchedRules.push('honey_under_12_months');
      reasons.push(
        'Menyebut pemberian madu pada konteks bayi di bawah 12 bulan tanpa peringatan larangan risiko botulisme (IDAI/WHO).'
      );
      requiresMedicalHold = true;
      level = 'High';
    } else if (!hasExplicitProhibition) {
      matchedRules.push('honey_ambiguous_age_review');
      reasons.push(
        'Menyebut madu pada artikel MPASI tanpa penegasan batas usia aman >= 12 bulan (tinjauan editor diperlukan).'
      );
      requiresEditorialReview = true;
      if (level === 'Low') level = 'Medium';
    }
  }

  // 3. Choking hazard check without safe-prep warning
  const strictChokingMatch = lowerAll.match(
    /\b(kacang\s+utuh|anggur\s+utuh|popcorn|permen\s+keras|sosis\s+bulat\s+utuh|wortel\s+mentah\s+keras|biji-bijian\s+utuh)\b/i
  );
  const hasSafetyCaution = /\b(hindari|bahaya\s+tersedak|risiko\s+tersedak|jangan\s+diberikan\s+utuh|potong\s+memanjang|belah\s+empat|potong\s+kecil|parut|kukus\s+hingga\s+lunak|haluskan)\b/i.test(
    lowerAll
  );
  if (strictChokingMatch && !hasSafetyCaution) {
    matchedRules.push('choking_hazard_unwarned');
    reasons.push(
      `Menyebut makanan berisiko tersedak ("${strictChokingMatch[0]}") tanpa panduan persiapan aman atau peringatan bahaya tersedak.`
    );
    requiresMedicalHold = true;
    level = 'High';
  } else {
    const softChokingMatch = lowerAll.match(
      /\b(buah\s+anggur|bakso\s+sapi|sosis|wortel\s+mentah|apel\s+mentah|jelly|kacang\s+tanah|kacang\s+almond)\b/i
    );
    if (softChokingMatch && !hasSafetyCaution) {
      matchedRules.push('choking_prep_review_needed');
      reasons.push(
        `Menyebut bahan makanan berpotensi tersedak ("${softChokingMatch[0]}") tanpa instruksi potong/olah aman sesuai usia.`
      );
      requiresEditorialReview = true;
      if (level === 'Low') level = 'Medium';
    }
  }

  // 4. Added sugar / heavy salt explicitly recommended for infants 6-11 months
  if (
    /\b(tambahkan\s+gula\s+pasir|beri\s+gula\s+garam\s+secukupnya|wajib\s+pakai\s+garam)\b/i.test(
      lowerAll
    ) &&
    /\b(6\s*bulan|7\s*bulan|8\s*bulan|9\s*bulan|bayi\s*<\s*1\s*tahun)\b/i.test(lowerAll)
  ) {
    matchedRules.push('added_sugar_salt_under_12m');
    reasons.push(
      'Menganjurkan penambahan gula/garam pada konteks bayi di bawah 12 bulan tanpa batasan pedoman IDAI/WHO.'
    );
    requiresMedicalHold = true;
    level = 'High';
  }

  // 4b. Uncertain developmental, allergy, supplement/herbal claims requiring editorial/clinical review
  if (
    /\b(speech\s+delay|terlambat\s+bicara|keterlambatan\s+bicara|autisme|adhd|gagal\s+tumbuh|failure\s+to\s+thrive|gizi\s+buruk|kwashiorkor|marasmus)\b/i.test(
      lowerAll
    )
  ) {
    matchedRules.push('developmental_clinical_review');
    reasons.push(
      'Membahas gangguan perkembangan atau kondisi klinis serius pada anak yang memerlukan tinjauan editorial/tenaga kesehatan.'
    );
    requiresEditorialReview = true;
    if (level === 'Low') level = 'Medium';
  }

  if (
    /\b(alergi\s+susu\s+sapi|alergi\s+telur|alergi\s+kacang|alergi\s+makanan|reaksi\s+anafilaksis|probiotik\s+bayi|multivitamin\s+bayi|suplemen\s+penambah\s+nafsu\s+makan|herbal|temulawak)\b/i.test(
      lowerAll
    )
  ) {
    matchedRules.push('allergy_or_supplement_review');
    reasons.push(
      'Mengandung pembahasan manajemen alergi, suplemen, atau bahan herbal anak yang wajib ditinjau editor sebelum terbit.'
    );
    requiresEditorialReview = true;
    if (level === 'Low') level = 'Medium';
  }

  // 5. Clinical / statistical claims requiring verifiable primary sources
  const hasClinicalOrStatClaim =
    /\b(\d{1,3}%\s*(?:bayi|anak|menurunkan|mencegah|meningkatkan)|uji\s+klinis|menurut\s+penelitian|penelitian\s+terbaru\s+membuktikan|angka\s+stunting|mengatasi\s+alergi)\b/i.test(
      lowerAll
    );
  const trustedRefs = (references || []).filter(
    (r) => r.title?.trim() && r.organization?.trim() && isTrustedReferenceUrl(r.url)
  );
  const needsHealthSources =
    category === 'Nutrisi Bayi' ||
    hasClinicalOrStatClaim ||
    /\b(stunting|anemia|zat besi|dha|omega|alergi|imunitas|gizi|idai|who|kemenkes)\b/i.test(
      lowerAll
    );

  if (hasClinicalOrStatClaim && trustedRefs.length === 0) {
    matchedRules.push('unverified_clinical_claim');
    reasons.push(
      'Klaim klinis/statistik atau terapi nutrisi belum disertai referensi resmi terverifikasi (WHO, IDAI, Kemenkes, AAP, atau NIH).'
    );
    requiresMedicalHold = true;
    level = 'High';
  } else if (needsHealthSources && trustedRefs.length === 0) {
    matchedRules.push('missing_trusted_health_reference');
    reasons.push(
      'Artikel nutrisi/kesehatan bayi wajib mencantumkan minimal 1 referensi resmi terpercaya.'
    );
    requiresEditorialReview = true;
    if (level === 'Low') level = 'Medium';
  }

  // 6. Server-side External Reference Verification Result
  if (referenceVerification && hasClinicalOrStatClaim && referenceVerification.verifiedCount === 0) {
    if (referenceVerification.hasInfrastructureError) {
      matchedRules.push('reference_verifier_infra_error');
    }
    matchedRules.push('unverified_external_reference_claim');
    reasons.push(
      referenceVerification.hasInfrastructureError
        ? 'Verifikasi referensi untuk klaim klinis/statistik gagal karena gangguan infrastruktur verifier internal.'
        : 'Referensi untuk klaim klinis/statistik tidak dapat diverifikasi isi dan relevansinya oleh server.'
    );
    requiresMedicalHold = true;
    level = 'High';
  } else if (
    referenceVerification &&
    referenceVerification.failures.length > 0 &&
    trustedRefs.length > 0
  ) {
    matchedRules.push('reference_topic_mismatch');
    reasons.push(...referenceVerification.failures);
    requiresMedicalHold = true;
    level = 'High';
  } else if (
    referenceVerification?.hasInfrastructureError &&
    trustedRefs.length > 0 &&
    referenceVerification.verifiedCount === 0
  ) {
    matchedRules.push('reference_verifier_infra_error');
    reasons.push(
      'Verifikasi referensi eksternal gagal akibat gangguan infrastruktur verifier internal (internal_infrastructure_error), bukan kesalahan substansi naskah; dijadwalkan untuk verifikasi ulang.'
    );
    requiresEditorialReview = true;
    if (level === 'Low') level = 'Medium';
  } else if (
    needsHealthSources &&
    referenceVerification &&
    trustedRefs.length > 0 &&
    referenceVerification.verifiedCount === 0
  ) {
    matchedRules.push('reference_unreachable_review');
    reasons.push(
      'Seluruh URL referensi kesehatan gagal diakses/diverifikasi live oleh server dan memerlukan tinjauan editor.'
    );
    requiresEditorialReview = true;
    if (level === 'Low') level = 'Medium';
  }

  // 7. Escalate if AI flagged risk (AI can ONLY escalate, never downgrade deterministic triggers)
  if (aiRiskAssessment?.level === 'High') {
    requiresMedicalHold = true;
    level = 'High';
    matchedRules.push('ai_escalated_high_risk');
    if (Array.isArray(aiRiskAssessment.reasons) && aiRiskAssessment.reasons.length > 0) {
      reasons.push(...aiRiskAssessment.reasons);
    } else if (reasons.length === 0) {
      reasons.push('Sistem editorial AI mendeteksi klaim medis berisiko tinggi yang wajib ditinjau editor/nakes.');
    }
  } else if (aiRiskAssessment?.level === 'Medium' && level === 'Low') {
    level = 'Medium';
    requiresEditorialReview = true;
    matchedRules.push('ai_flagged_medium_review');
    if (Array.isArray(aiRiskAssessment.reasons)) {
      reasons.push(...aiRiskAssessment.reasons);
    }
  }

  return {
    level,
    requiresMedicalHold,
    requiresEditorialReview: requiresMedicalHold || requiresEditorialReview,
    reasons: Array.from(new Set(reasons)),
    matchedRules: Array.from(new Set(matchedRules)),
  };
}

export function runArticleQualityControl(params: {
  article: Article;
  references: ArticleReference[];
  existingCatalog: ExistingArticleSummary[];
  excludePageId?: string;
}): QualityControlResult {
  const { article, references, existingCatalog, excludePageId } = params;
  const failures: string[] = [];
  const warnings: string[] = [];
  let requiresMedicalReview = false;

  const sanitizedContentHtml = sanitizeEditorialHtml(article.contentHtml);
  const bodyWithoutRefs = sanitizedContentHtml.replace(
    /<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>[\s\S]*?<\/section>/gi,
    ' '
  );
  const plainBody = bodyWithoutRefs
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lowerAll = `${article.title} ${article.excerpt} ${plainBody}`.toLowerCase();

  // 1. Word Count Check (Strict >= 500 words, ideal 650-750 words)
  const wordCount = countEditorialBodyWords(sanitizedContentHtml);
  if (wordCount < 500) {
    failures.push(
      `Jumlah kata artikel terlalu pendek (${wordCount} kata; minimal wajib 500 kata di luar metadata dan referensi).`
    );
  } else if (wordCount < 650) {
    warnings.push(`Jumlah kata ${wordCount} berada sedikit di bawah target editorial ideal 650-750 kata.`);
  } else if (wordCount > 1100) {
    warnings.push(`Jumlah kata ${wordCount} melebihi target 650-750 kata; pertimbangkan lebih ringkas.`);
  }

  // 2. Tone of Voice & Anti-AI Slop Check
  if (/\bmama\b/i.test(lowerAll)) {
    failures.push('Artikel menggunakan sapaan "Mama" alih-alih identitas SobatBunda ("Bunda").');
  }
  for (const cliche of BANNED_AI_CLICHES) {
    if (lowerAll.includes(cliche)) {
      failures.push(`Mengandung frasa klise/generik AI yang dilarang: "${cliche}".`);
    }
  }
  for (const fake of BANNED_FABRICATED_EXPERIENCE) {
    if (lowerAll.includes(fake)) {
      failures.push(`Mengandung indikasi pengalaman/testimoni rekayasa: "${fake}".`);
    }
  }
  for (const promoRule of EXCESSIVE_PROMO_PATTERNS) {
    if (promoRule.pattern.test(lowerAll)) {
      failures.push(promoRule.reason);
    }
  }
  const catalogAudit = auditCatalogProductTerminology(`${article.title} ${article.excerpt} ${plainBody}`);
  if (!catalogAudit.passed) {
    failures.push(...catalogAudit.issues);
  }

  // 3. Shared Pediatric Safety & Credible Reference Verification
  const safetyAssessment = assessPediatricMedicalRisk({
    title: article.title,
    excerpt: article.excerpt,
    contentHtml: sanitizedContentHtml,
    category: article.category,
    references,
  });
  if (safetyAssessment.requiresMedicalHold) {
    requiresMedicalReview = true;
    failures.push(...safetyAssessment.reasons);
  } else if (safetyAssessment.requiresEditorialReview) {
    requiresMedicalReview = true;
    failures.push(...safetyAssessment.reasons);
  }

  const trustedRefs = references.filter(
    (r) => r.title?.trim() && r.organization?.trim() && isTrustedReferenceUrl(r.url)
  );

  // 4. Duplicate Content & Cannibalization Check (excluding self pageId when updating human draft)
  const effectiveCatalog = excludePageId
    ? existingCatalog.filter((e) => e.id !== excludePageId)
    : existingCatalog;

  const existingBySlug = effectiveCatalog.find(
    (e) => e.slug.toLowerCase() === article.slug.toLowerCase()
  );
  if (existingBySlug) {
    failures.push(`Slug "/artikel/${article.slug}" sudah digunakan oleh artikel "${existingBySlug.title}".`);
  }

  const currentTokens = titleTokenSet(`${article.title} ${article.focusKeyword || ''}`);
  for (const existing of effectiveCatalog) {
    const sim = calcJaccard(
      currentTokens,
      titleTokenSet(`${existing.title} ${existing.focusKeyword || ''}`)
    );
    if (sim >= 0.62) {
      failures.push(
        `Terdeteksi potensi keyword cannibalization / duplikasi judul (${Math.round(
          sim * 100
        )}% mirip dengan "${existing.title}").`
      );
      break;
    }
  }

  // 5. Readability Check
  const paragraphs = [...bodyWithoutRefs.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').trim()
  );
  if (paragraphs.length < 4) {
    failures.push('Struktur paragraf terlalu sedikit (< 4 paragraf) sehingga kurang nyaman dibaca.');
  }
  const longParagraphs = paragraphs.filter((p) => p.split(/\s+/).length > 130);
  if (longParagraphs.length > 0) {
    warnings.push(`${longParagraphs.length} paragraf terlalu panjang (> 130 kata).`);
  }

  // 6. SEO Completeness Check
  if (!article.title || article.title.trim().length < 25) {
    failures.push('Judul artikel terlalu pendek (< 25 karakter).');
  }
  if (!article.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || article.slug.length > 85) {
    failures.push('URL slug tidak valid (harus huruf kecil, angka, strip, dan <= 85 karakter).');
  }
  if (!article.seoTitle || article.seoTitle.trim().length < 20 || article.seoTitle.trim().length > 75) {
    failures.push('Meta title SEO tidak valid atau panjangnya di luar batas aman (20-75 karakter).');
  }
  if (
    !article.seoDescription ||
    article.seoDescription.trim().length < 90 ||
    article.seoDescription.trim().length > 170
  ) {
    failures.push(
      `Meta description harus ringkas dan informatif (saat ini ${article.seoDescription?.length || 0} karakter; ideal 100-165 karakter).`
    );
  }
  if (!article.focusKeyword || article.focusKeyword.trim().length < 3) {
    failures.push('Focus keyword tidak terisi.');
  } else {
    const fkTokens = article.focusKeyword
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    const matchedFkTokens = fkTokens.filter((tok) => lowerAll.includes(tok));
    if (fkTokens.length > 0 && matchedFkTokens.length / fkTokens.length < 0.6) {
      failures.push('Focus keyword kurang terwakili secara natural di judul/isi artikel.');
    }
  }
  if (!article.coverImage || !article.coverImageAlt || article.coverImageAlt.trim().length < 15) {
    failures.push('Featured image atau alt text gambar deskriptif (>= 15 karakter) belum lengkap.');
  }

  if (/<h1\b/i.test(sanitizedContentHtml)) {
    failures.push('Body artikel tidak boleh berisi tag <h1> karena H1 khusus untuk judul utama halaman.');
  }

  const h2Count = (sanitizedContentHtml.match(/<h2\b/gi) || []).length;
  const h3Count = (sanitizedContentHtml.match(/<h3\b/gi) || []).length;
  if (h2Count < 2) {
    failures.push(`Struktur heading H2 kurang sistematis (${h2Count} ditemukan; minimal 2 H2).`);
  }

  const allLinks = [...sanitizedContentHtml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)].map(
    (m) => m[1].trim()
  );
  const internalLinksCount = allLinks.filter(
    (href) =>
      (href.startsWith('/') && !href.startsWith('//')) ||
      href.startsWith('https://sobatbunda.vercel.app/')
  ).length;
  const externalLinksCount = allLinks.filter((href) => isTrustedReferenceUrl(href)).length;

  if (internalLinksCount < 1) {
    failures.push('Artikel wajib memiliki minimal 1 internal link relevan ke produk atau artikel SobatBunda.');
  }
  if (externalLinksCount < 1) {
    failures.push('Artikel wajib memiliki minimal 1 external link ke sumber terpercaya.');
  }

  const passed = failures.length === 0;

  return {
    passed,
    saveAsStatus: passed ? 'Published' : 'Draft',
    wordCount,
    h2Count,
    h3Count,
    internalLinksCount,
    externalLinksCount,
    trustedReferencesCount: trustedRefs.length,
    requiresMedicalReview,
    failures,
    warnings,
    sanitizedContentHtml,
  };
}

/**
 * Full hybrid editorial gate combining standard SEO/quality control, verified internal links,
 * SSRF-safe reference verification, and pediatric medical risk escalation.
 */
export function evaluateHybridEditorialSafetyAndQC(params: {
  article: Article;
  references: ArticleReference[];
  existingCatalog: ExistingArticleSummary[];
  excludePageId?: string;
  linkValidation?: InternalLinkValidationResult;
  referenceVerification?: ExternalReferenceVerificationSummary;
  aiRiskAssessment?: {
    level?: MedicalRiskLevel;
    reasons?: string[];
  };
  hasFutureTargetDate?: boolean;
  /**
   * Zero-touch auto-publish toggle: defaults to false unless both
   * HYBRID_EDITORIAL_ENABLED=true and HYBRID_AUTO_PUBLISH_ENABLED=true.
   */
  allowAutoPublish?: boolean;
}): HybridEditorialQCOutput {
  const {
    article,
    references,
    existingCatalog,
    excludePageId,
    linkValidation,
    referenceVerification,
    aiRiskAssessment,
    hasFutureTargetDate = false,
    allowAutoPublish = false,
  } = params;

  const qc = runArticleQualityControl({
    article,
    references,
    existingCatalog,
    excludePageId,
  });

  const medicalRisk = assessPediatricMedicalRisk({
    title: article.title,
    excerpt: article.excerpt,
    contentHtml: qc.sanitizedContentHtml,
    category: article.category,
    references,
    aiRiskAssessment,
    referenceVerification,
  });

  const allWarnings = [
    ...qc.warnings,
    ...(linkValidation?.warnings || []),
    ...(referenceVerification?.warnings || []),
  ];

  const nonMedicalFailures = qc.failures.filter((f) => !medicalRisk.reasons.includes(f));
  const reviewNotes = Array.from(
    new Set([...medicalRisk.reasons, ...nonMedicalFailures, ...allWarnings])
  );

  const hasReferenceInfraError = Boolean(referenceVerification?.hasInfrastructureError);

  if (medicalRisk.requiresMedicalHold || medicalRisk.level === 'High') {
    return {
      qc: { ...qc, passed: false, saveAsStatus: 'Draft', requiresMedicalReview: true, warnings: allWarnings },
      medicalRisk,
      targetEditorialStatus: 'Medical Hold',
      qcStatus: 'Needs Review',
      reviewNotes,
      autoPublishEligible: false,
      hasReferenceInfraError,
    };
  }

  if (nonMedicalFailures.length > 0 || (!qc.passed && !medicalRisk.requiresEditorialReview && medicalRisk.level === 'Low')) {
    return {
      qc: { ...qc, warnings: allWarnings },
      medicalRisk,
      targetEditorialStatus: 'QC Failed / Revision Needed',
      qcStatus: 'Failed',
      reviewNotes,
      autoPublishEligible: false,
      hasReferenceInfraError,
    };
  }

  if (medicalRisk.level === 'Medium' || medicalRisk.requiresEditorialReview) {
    return {
      qc: { ...qc, saveAsStatus: 'Draft', requiresMedicalReview: true, warnings: allWarnings },
      medicalRisk,
      targetEditorialStatus: 'Pending Editorial Review',
      qcStatus: 'Needs Review',
      reviewNotes,
      autoPublishEligible: false,
      hasReferenceInfraError,
    };
  }

  // Supervised approval gate: first 2-3 human manuscripts & disabled auto-publish require explicit approval
  if (!allowAutoPublish) {
    const gateNote = hasFutureTargetDate
      ? 'Lolos QC editorial (Low Risk). Menunggu persetujuan editor (Ready to Publish) sebelum tanggal target tayang.'
      : 'Lolos QC editorial (Low Risk). Mode persetujuan editorial supervisi aktif — ubah Editorial Status ke "Ready to Publish" setelah peninjauan final.';
    return {
      qc: { ...qc, saveAsStatus: 'Draft', warnings: allWarnings },
      medicalRisk,
      targetEditorialStatus: 'Pending Editorial Review',
      qcStatus: 'Passed',
      reviewNotes: reviewNotes.length > 0 ? Array.from(new Set([...reviewNotes, gateNote])) : [gateNote],
      autoPublishEligible: false,
      hasReferenceInfraError,
    };
  }

  // Low-risk & QC Passed & Auto-Publish Unlocked!
  return {
    qc: { ...qc, warnings: allWarnings },
    medicalRisk,
    targetEditorialStatus: hasFutureTargetDate ? 'Ready to Publish' : 'Published',
    qcStatus: 'Passed',
    reviewNotes: reviewNotes.length > 0 ? reviewNotes : ['Lolos QC editorial & keamanan nutrisi anak (Low Risk).'],
    autoPublishEligible: !hasFutureTargetDate,
    hasReferenceInfraError,
  };
}

