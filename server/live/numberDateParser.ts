import type {
  LiveDateConfidence,
  LiveDateSource,
  LiveMetricPrecision,
} from '../../src/lib/liveChronicleTypes.ts';

export interface ParsedMetricNumber {
  value: number | null;
  precision: LiveMetricPrecision;
  rawText: string | null;
}

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  januari: 1,
  feb: 2,
  february: 2,
  februari: 2,
  mar: 3,
  march: 3,
  maret: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  june: 6,
  juni: 6,
  jul: 7,
  july: 7,
  juli: 7,
  aug: 8,
  august: 8,
  agt: 8,
  agustus: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  nop: 11,
  dec: 12,
  december: 12,
  des: 12,
  desember: 12,
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2020 || year > 2035) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (!isValidCalendarDate(year, month, day)) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Parses Indonesian and English metric strings while preserving exact vs approximate precision.
 * Examples:
 * - "30.828" (ID thousands) -> 30828 exact
 * - "30,828" (EN thousands) -> 30828 exact
 * - "1,2 rb" / "1.2K" -> 1200 approximate
 * - "1,5 jt" / "1.5M" -> 1500000 approximate
 * - "Rp 1.250.000" -> 1250000 exact
 * - "Rp 450rb" -> 450000 approximate
 * - "-" / "N/A" / "--" -> null unknown
 */
export function parseLocalizedMetricNumber(
  raw: string | number | null | undefined,
  options?: { isCurrency?: boolean }
): ParsedMetricNumber {
  if (raw === null || raw === undefined) {
    return { value: null, precision: 'unknown', rawText: null };
  }

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      return { value: null, precision: 'unknown', rawText: String(raw) };
    }
    return { value: raw, precision: 'exact', rawText: String(raw) };
  }

  const rawText = raw.trim();
  if (!rawText || /^(-|--|—|n\/a|na|null|none|\?)$/i.test(rawText)) {
    return { value: null, precision: 'unknown', rawText: rawText || null };
  }

  const hasApproxMarker = /^[~≈]|plus|\+$/i.test(rawText);
  let working = rawText
    .replace(/[~≈+]/g, '')
    .replace(/\b(rp|idr|usd|pcs|unit|units|kali|views|likes|comments|komentar|shares|bagikan|orders|pesanan)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (options?.isCurrency) {
    working = working.replace(/^rp\.?\s*/i, '').trim();
  }

  // Detect suffix multiplier (Indonesian & English)
  let multiplier = 1;
  let isAbbreviated = false;
  const suffixMatch = working.match(/^([0-9.,\s]+?)\s*(rb|ribu|k|jt|juta|m|bio|miliar|b)\.?$/i);
  if (suffixMatch) {
    working = suffixMatch[1].trim();
    const suf = suffixMatch[2].toLowerCase();
    if (suf === 'rb' || suf === 'ribu' || suf === 'k') {
      multiplier = 1_000;
      isAbbreviated = true;
    } else if (suf === 'jt' || suf === 'juta' || suf === 'm') {
      multiplier = 1_000_000;
      isAbbreviated = true;
    } else if (suf === 'bio' || suf === 'miliar' || suf === 'b') {
      multiplier = 1_000_000_000;
      isAbbreviated = true;
    }
  }

  // Remove internal spaces between digits
  working = working.replace(/\s+/g, '');
  if (!/^[0-9.,]+$/.test(working)) {
    return { value: null, precision: 'unknown', rawText };
  }

  let normalizedStr = working;
  const hasDot = working.includes('.');
  const hasComma = working.includes(',');

  if (hasDot && hasComma) {
    // Whichever appears last is the decimal separator
    const lastDot = working.lastIndexOf('.');
    const lastComma = working.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Indonesian style: 1.250,50
      normalizedStr = working.replace(/\./g, '').replace(',', '.');
    } else {
      // English style: 1,250.50
      normalizedStr = working.replace(/,/g, '');
    }
  } else if (hasDot) {
    const parts = working.split('.');
    if (isAbbreviated) {
      // e.g. 1.2K or 1.25M -> decimal dot
      normalizedStr = working;
    } else if (parts.length > 2) {
      // e.g. 1.250.000 -> thousands dots
      normalizedStr = working.replace(/\./g, '');
    } else if (parts[1].length === 3 && Number(parts[0]) >= 1) {
      // e.g. 30.828 -> ID thousands separator (very common in TikTok ID screenshots)
      normalizedStr = working.replace(/\./g, '');
    } else {
      // e.g. 12.5 -> decimal
      normalizedStr = working;
    }
  } else if (hasComma) {
    const parts = working.split(',');
    if (isAbbreviated) {
      // e.g. 1,2 rb -> decimal comma
      normalizedStr = working.replace(',', '.');
    } else if (parts.length > 2) {
      // e.g. 1,250,000 -> thousands commas
      normalizedStr = working.replace(/,/g, '');
    } else if (parts[1].length === 3 && Number(parts[0]) >= 1) {
      // e.g. 30,828 -> EN thousands separator
      normalizedStr = working.replace(/,/g, '');
    } else {
      // e.g. 12,5 -> ID decimal
      normalizedStr = working.replace(',', '.');
    }
  }

  const parsed = Number(normalizedStr);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { value: null, precision: 'unknown', rawText };
  }

  const finalValue = Math.round(parsed * multiplier * 100) / 100;
  return {
    value: finalValue,
    precision: isAbbreviated || hasApproxMarker ? 'approximate' : 'exact',
    rawText,
  };
}

/**
 * Parses duration strings into seconds (for avgWatchSeconds) or minutes (for broadcast duration).
 * Examples:
 * - "01:02:15" -> 3735 sec
 * - "1:24" / "01:24" -> 84 sec
 * - "1 jam 15 menit" / "1h 15m" -> 4500 sec
 * - "45 dtk" / "45s" / "45 sec" -> 45 sec
 * - "2m 12d" / "2m 12s" -> 132 sec
 */
export function parseDurationToSeconds(
  raw: string | number | null | undefined,
  numericUnitHint: 'seconds' | 'minutes' = 'seconds'
): ParsedMetricNumber {
  if (raw === null || raw === undefined) {
    return { value: null, precision: 'unknown', rawText: null };
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      return { value: null, precision: 'unknown', rawText: String(raw) };
    }
    const sec = numericUnitHint === 'minutes' ? Math.round(raw * 60) : Math.round(raw);
    return { value: sec, precision: 'exact', rawText: String(raw) };
  }

  const rawText = raw.trim();
  if (!rawText || /^(-|--|—|n\/a|na|null)$/i.test(rawText)) {
    return { value: null, precision: 'unknown', rawText: rawText || null };
  }

  const hasApprox = /^[~≈]/i.test(rawText);

  // HH:MM:SS or MM:SS
  const colonMatch = rawText.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/);
  if (colonMatch) {
    const a = Number(colonMatch[1]);
    const b = Number(colonMatch[2]);
    const c = colonMatch[3] !== undefined ? Number(colonMatch[3]) : null;
    const total = c !== null ? a * 3600 + b * 60 + c : a * 60 + b;
    return { value: total, precision: hasApprox ? 'approximate' : 'exact', rawText };
  }

  // Natural language units (ID + EN)
  let total = 0;
  let matched = false;
  const hourMatch = rawText.match(/(\d+(?:[.,]\d+)?)\s*(jam|hr|hrs|hour|hours|j|h)(?![a-z])/i);
  const minMatch = rawText.match(/(\d+(?:[.,]\d+)?)\s*(menit|mnt|min|mins|minute|minutes|m)(?![a-z])/i);
  const secMatch = rawText.match(/(\d+(?:[.,]\d+)?)\s*(detik|dtk|sec|secs|second|seconds|d|s)(?![a-z])/i);

  if (hourMatch) {
    total += Number(hourMatch[1].replace(',', '.')) * 3600;
    matched = true;
  }
  if (minMatch) {
    total += Number(minMatch[1].replace(',', '.')) * 60;
    matched = true;
  }
  if (secMatch) {
    total += Number(secMatch[1].replace(',', '.'));
    matched = true;
  }

  if (matched) {
    return { value: Math.round(total), precision: hasApprox ? 'approximate' : 'exact', rawText };
  }

  // Fallback bare number using hint
  const num = parseLocalizedMetricNumber(rawText);
  if (num.value !== null) {
    return {
      value: numericUnitHint === 'minutes' ? Math.round(num.value * 60) : Math.round(num.value),
      precision: num.precision,
      rawText,
    };
  }

  return { value: null, precision: 'unknown', rawText };
}

export function parseDurationToMinutes(raw: string | number | null | undefined): ParsedMetricNumber {
  const sec = parseDurationToSeconds(raw, 'minutes');
  if (sec.value === null) return sec;
  return {
    value: Math.round((sec.value / 60) * 10) / 10,
    precision: sec.precision,
    rawText: sec.rawText,
  };
}

/**
 * Parses localized dates into canonical YYYY-MM-DD (never uses upload time or filename).
 */
export function parseLocalizedDateIso(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!text) return null;

  // ISO YYYY-MM-DD
  const iso = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (iso) {
    return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  // DD Mon YYYY (ID or EN), e.g., "25 Nov 2026" or "12 Desember 2026"
  const dmyText = text.match(/\b(\d{1,2})\s+([A-Za-z]+)\.?\s+(20\d{2})\b/);
  if (dmyText) {
    const month = MONTH_NAME_MAP[dmyText[2].toLowerCase()];
    if (month) return toIsoDate(Number(dmyText[3]), month, Number(dmyText[1]));
  }

  // Mon DD, YYYY (EN), e.g., "Nov 25, 2026"
  const mdyText = text.match(/\b([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(20\d{2})\b/);
  if (mdyText) {
    const month = MONTH_NAME_MAP[mdyText[1].toLowerCase()];
    if (month) return toIsoDate(Number(mdyText[3]), month, Number(mdyText[2]));
  }

  // DD/MM/YYYY or DD-MM-YYYY (Indonesian default when first <= 31 and second <= 12)
  const dmyNum = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (dmyNum) {
    const first = Number(dmyNum[1]);
    const second = Number(dmyNum[2]);
    const year = Number(dmyNum[3]);
    if (second <= 12 && first <= 31) {
      const idDate = toIsoDate(year, second, first);
      if (idDate) return idDate;
    }
    if (first <= 12 && second <= 31) {
      return toIsoDate(year, first, second);
    }
  }

  return null;
}

export interface PartialMonthDay {
  month: number; // 1..12
  day: number; // 1..31
  rawText: string;
}

/**
 * Extracts a partial date lacking an explicit year (e.g., "Oct 29", "29 Okt", "29 Oktober").
 * NEVER guesses or invents a year from today's date or screenshot capture date.
 */
export function parsePartialMonthDay(raw: string | null | undefined): PartialMonthDay | null {
  if (!raw || typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!text) return null;
  // If a full 4-digit year is already present, it's not a partial date.
  if (/\b20\d{2}\b/.test(text)) return null;

  const mdy = text.match(/\b([A-Za-z]+)\.?\s+(\d{1,2})\b/);
  if (mdy) {
    const month = MONTH_NAME_MAP[mdy[1].toLowerCase()];
    const day = Number(mdy[2]);
    if (month && day >= 1 && day <= 31) {
      return { month, day, rawText: mdy[0].trim() };
    }
  }

  const dmy = text.match(/\b(\d{1,2})\s+([A-Za-z]+)\.?\b/);
  if (dmy) {
    const month = MONTH_NAME_MAP[dmy[2].toLowerCase()];
    const day = Number(dmy[1]);
    if (month && day >= 1 && day <= 31) {
      return { month, day, rawText: dmy[0].trim() };
    }
  }

  return null;
}

/**
 * Matches a partial month-day (e.g. "Oct 29") strictly against verified full dates
 * from historical LIVE Analytics records. Returns an ISO date ONLY when unambiguous.
 */
export function resolvePartialDateAgainstHistory(
  partial: PartialMonthDay | string | null | undefined,
  verifiedDatesIso: Array<string | null | undefined>
): { resolvedDateIso: string | null; ambiguousMatches: string[] } {
  const parsed = typeof partial === 'string' ? parsePartialMonthDay(partial) : partial;
  if (!parsed) return { resolvedDateIso: null, ambiguousMatches: [] };
  const suffix = `-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
  const matches = Array.from(
    new Set(
      verifiedDatesIso
        .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
        .filter((d) => d.endsWith(suffix))
    )
  ).sort();

  if (matches.length === 1) {
    return { resolvedDateIso: matches[0], ambiguousMatches: [] };
  }
  return { resolvedDateIso: null, ambiguousMatches: matches };
}

/**
 * Parses a local time string like "19:30", "19.30 WIB", "7:30 PM" into 24-hour "HH:mm".
 */
export function parseLocalTimeHHMM(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const text = raw.trim().toUpperCase();
  const match = text.match(/\b(\d{1,2})[:.](\d{2})(?:\s*(AM|PM))?\b/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3];
  if (minute < 0 || minute > 59) return null;
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23) return null;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function timeMinutesDiff(startHHMM: string, endHHMM: string): number | null {
  const sMatch = startHHMM.match(/^(\d{2}):(\d{2})$/);
  const eMatch = endHHMM.match(/^(\d{2}):(\d{2})$/);
  if (!sMatch || !eMatch) return null;
  const sMin = Number(sMatch[1]) * 60 + Number(sMatch[2]);
  let eMin = Number(eMatch[1]) * 60 + Number(eMatch[2]);
  // Handle broadcasts crossing midnight
  if (eMin < sMin) eMin += 24 * 60;
  return eMin - sMin;
}

export interface ExtractedFilenameDate {
  dateIso: string | null;
  timeLocal: string | null;
  rawMatch: string | null;
}

/**
 * Extracts a provisional broadcast date (WIB / Asia/Jakarta wall-clock date)
 * from common screenshot/WhatsApp filenames without modifying or using upload time.
 *
 * Supported patterns:
 * - WhatsApp Image 2026-12-23 at 17.25.44.webp / .jpeg / .jpg / .png
 * - Screenshot_20261223_172544.png / Screenshot_2026-12-23-17-25-44.png
 * - IMG_20261223_172544.jpg / IMG-20261223-WA0001.jpg
 * - 2026-12-23.png / 20261223.png
 */
export function extractDateFromFilename(
  filename: string | null | undefined
): ExtractedFilenameDate {
  if (!filename || typeof filename !== 'string') {
    return { dateIso: null, timeLocal: null, rawMatch: null };
  }
  const base = filename
    .replace(/\\/g, '/')
    .split('/')
    .pop() || '';
  const withoutExt = base.replace(/\.[a-z0-9]{2,5}$/i, '').trim();
  if (!withoutExt) {
    return { dateIso: null, timeLocal: null, rawMatch: null };
  }

  // 1) WhatsApp / descriptive date + time: "WhatsApp Image 2026-12-23 at 17.25.44"
  const waMatch = withoutExt.match(
    /(20\d{2})[-_./](\d{2})[-_./](\d{2})(?:\s*(?:at|pukul|_|T|-)\s*(\d{2})[:._-](\d{2})(?:[:._-](\d{2}))?)?/i
  );
  if (waMatch) {
    const dateIso = toIsoDate(Number(waMatch[1]), Number(waMatch[2]), Number(waMatch[3]));
    if (dateIso) {
      let timeLocal: string | null = null;
      if (waMatch[4] && waMatch[5]) {
        const hh = Number(waMatch[4]);
        const mm = Number(waMatch[5]);
        if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
          timeLocal = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        }
      }
      return { dateIso, timeLocal, rawMatch: waMatch[0].trim() };
    }
  }

  // 2) Compact camera/screenshot format: Screenshot_20261223_172544 or IMG_20261223_172544
  const compactDateTime = withoutExt.match(
    /(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[-_T ](\d{2})(\d{2})(\d{2})?(?:$|[^0-9])/
  );
  if (compactDateTime) {
    const dateIso = toIsoDate(
      Number(compactDateTime[1]),
      Number(compactDateTime[2]),
      Number(compactDateTime[3])
    );
    if (dateIso) {
      let timeLocal: string | null = null;
      const hh = Number(compactDateTime[4]);
      const mm = Number(compactDateTime[5]);
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        timeLocal = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      }
      return { dateIso, timeLocal, rawMatch: compactDateTime[0].replace(/^[^0-9]+|[^0-9]+$/g, '') };
    }
  }

  // 3) Standalone compact YYYYMMDD: "20261223" or "IMG-20261223-WA0001"
  const compactDateOnly = withoutExt.match(
    /(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:$|[^0-9])/
  );
  if (compactDateOnly) {
    const dateIso = toIsoDate(
      Number(compactDateOnly[1]),
      Number(compactDateOnly[2]),
      Number(compactDateOnly[3])
    );
    if (dateIso) {
      return {
        dateIso,
        timeLocal: null,
        rawMatch: compactDateOnly[0].replace(/^[^0-9]+|[^0-9]+$/g, ''),
      };
    }
  }

  return { dateIso: null, timeLocal: null, rawMatch: null };
}

/**
 * Converts an EXIF timestamp ("YYYY:MM:DD HH:MM:SS") with optional timezone offset
 * (e.g. "+00:00", "+07:00", "-08:00") into Asia/Jakarta (UTC+7) YYYY-MM-DD and HH:mm.
 * When no offset is embedded, preserves local wall-clock date/time as WIB.
 */
export function convertExifDateTimeToJakarta(
  rawDateTime: string | null | undefined,
  offsetRaw?: string | null
): { dateIso: string | null; timeLocal: string | null } {
  if (!rawDateTime || typeof rawDateTime !== 'string') {
    return { dateIso: null, timeLocal: null };
  }
  const m = rawDateTime
    .trim()
    .match(/^(20\d{2})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return { dateIso: null, timeLocal: null };

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] ? Number(m[6]) : 0;

  if (!isValidCalendarDate(year, month, day) || hour > 23 || minute > 59 || second > 59) {
    return { dateIso: null, timeLocal: null };
  }

  const offsetMatch = offsetRaw?.trim().match(/^([+-])(\d{2}):?(\d{2})$/);
  if (offsetMatch) {
    const sign = offsetMatch[1] === '-' ? -1 : 1;
    const offsetMinutes = sign * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3]));
    const utcMs =
      Date.UTC(year, month - 1, day, hour, minute, second) - offsetMinutes * 60_000;
    const wibDate = new Date(utcMs);
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(wibDate).map((p) => [p.type, p.value]));
    const hh = parts.hour === '24' ? '00' : parts.hour;
    return {
      dateIso: `${parts.year}-${parts.month}-${parts.day}`,
      timeLocal: `${hh}:${parts.minute}`,
    };
  }

  return {
    dateIso: toIsoDate(year, month, day),
    timeLocal: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

/**
 * Guards against proposed future schedule strings ("Otomatis jadwalkan LIVE-mu berikutnya")
 * leaking into a completed broadcast date field.
 */
export function looksLikeFutureScheduleText(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return /otomatis\s+jadwalkan|jadwalkan\s+live(?:-mu)?\s+berikutnya|live\s+berikutnya|auto[\s-]?schedule|next\s+live|schedule\s+your\s+next/i.test(
    raw
  );
}

export interface BroadcastDateResolution {
  dateIso: string | null;
  source: LiveDateSource;
  confidence: LiveDateConfidence;
  rawEvidence: string | null;
  needsConfirmation: boolean;
}

/**
 * Enforces the 4-tier broadcast date priority for SobatBunda LIVE Chronicle:
 * 1. Explicit broadcast date inside the TikTok performance report (high confidence)
 * 2. Date extracted from original filename (provisional — requires confirmation)
 * 3. Original image capture metadata e.g. EXIF DateTimeOriginal (provisional — requires confirmation)
 * 4. Missing -> manual confirmation required
 *
 * Upload timestamp is NEVER used as a broadcast date.
 */
export function resolveBroadcastDateFallback(input: {
  explicitDateIso: string | null | undefined;
  explicitRawText?: string | null;
  partialDateRaw?: string | null;
  originalFilename?: string | null;
  exifDateIso?: string | null;
  exifRawText?: string | null;
  exifSourceTag?: string | null;
  ignoredFutureScheduleText?: string | null;
}): BroadcastDateResolution {
  const explicitValid =
    input.explicitDateIso &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.explicitDateIso) &&
    !looksLikeFutureScheduleText(input.explicitRawText) &&
    !(
      input.ignoredFutureScheduleText &&
      input.explicitRawText &&
      input.ignoredFutureScheduleText.trim().toLowerCase() ===
        input.explicitRawText.trim().toLowerCase()
    );

  if (explicitValid) {
    return {
      dateIso: input.explicitDateIso!,
      source: 'report_explicit',
      confidence: 'high',
      rawEvidence: input.explicitRawText || input.explicitDateIso!,
      needsConfirmation: false,
    };
  }

  // If the screenshot visibly shows a partial broadcast date (e.g. "19 Nov" without year),
  // NEVER substitute a screenshot/WhatsApp filename date like today's upload date.
  const partialRaw = typeof input.partialDateRaw === 'string' ? input.partialDateRaw.trim() : '';
  if (partialRaw && !looksLikeFutureScheduleText(partialRaw)) {
    return {
      dateIso: null,
      source: 'missing',
      confidence: 'missing',
      rawEvidence: partialRaw,
      needsConfirmation: true,
    };
  }

  const fromFilename = extractDateFromFilename(input.originalFilename);
  if (fromFilename.dateIso) {
    return {
      dateIso: fromFilename.dateIso,
      source: 'filename',
      confidence: 'provisional',
      rawEvidence: input.originalFilename?.trim() || fromFilename.rawMatch,
      needsConfirmation: true,
    };
  }

  if (input.exifDateIso && /^\d{4}-\d{2}-\d{2}$/.test(input.exifDateIso)) {
    const label = input.exifSourceTag
      ? `EXIF ${input.exifSourceTag}: ${input.exifRawText || input.exifDateIso}`
      : input.exifRawText || input.exifDateIso;
    return {
      dateIso: input.exifDateIso,
      source: 'exif_metadata',
      confidence: 'provisional',
      rawEvidence: label,
      needsConfirmation: true,
    };
  }

  return {
    dateIso: null,
    source: 'missing',
    confidence: 'missing',
    rawEvidence: null,
    needsConfirmation: true,
  };
}
