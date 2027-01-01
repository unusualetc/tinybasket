import type { PortfolioChapterId } from './portfolioData';

export type PresentationMode = 'normal' | 'presenter' | 'audience';

export type AudienceConnectionStatus = 'waiting' | 'connected' | 'disconnected';

export type SlideStatesMap = Record<string, Record<string, unknown>>;

export interface SlideActionEvent {
  actionId: string;
  slideId: string;
  name: string;
  payload?: unknown;
}

export interface PresenterSessionSnapshot {
  sessionId: string;
  slideIndex: number;
  slideStep?: number;
  chapterId: PortfolioChapterId;
  blackScreen: boolean;
  replayEpoch: number;
  slideStates?: SlideStatesMap;
  lightbox?: unknown | null;
  seq: number;
  updatedAt: number;
}

export type PresenterSyncPayload =
  | {
      type: 'SYNC_STATE';
      slideIndex: number;
      slideStep?: number;
      chapterId: PortfolioChapterId;
      blackScreen: boolean;
      replayEpoch: number;
      slideStates?: SlideStatesMap;
      lightbox?: unknown | null;
      seq: number;
    }
  | {
      type: 'PATCH_SLIDE_STATE';
      slideId: string;
      key: string;
      value: unknown;
      seq: number;
    }
  | {
      type: 'SYNC_LIGHTBOX';
      lightbox: unknown | null;
      seq: number;
    }
  | {
      type: 'TRIGGER_SLIDE_ACTION';
      actionId: string;
      slideId: string;
      name: string;
      payload?: unknown;
      seq: number;
    }
  | { type: 'AUDIENCE_READY' }
  | { type: 'REQUEST_STATE' }
  | { type: 'HEARTBEAT' }
  | { type: 'AUDIENCE_BYE' }
  | { type: 'END_SESSION' };

export interface PresenterSyncEnvelope {
  channel: string;
  sessionId: string;
  msgId: string;
  senderId: string;
  ts: number;
  payload: PresenterSyncPayload;
}

const CHANNEL_PREFIX = 'sobatbunda-presenter-v1';
const SNAPSHOT_KEY_PREFIX = 'sobatbunda-presenter-state';
const SYNC_KEY_PREFIX = 'sobatbunda-presenter-sync';
const NOTES_FONT_KEY = 'sobatbunda-presenter-notes-fontsize';
const MAX_SEEN_IDS = 80;

export function createSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `sb-${Date.now().toString(36)}-${rand}`;
}

export function createActionId(name = 'act'): string {
  return `${name}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function sanitizeSlideStates(raw: unknown): SlideStatesMap {
  if (!isPlainObject(raw)) return {};
  const result: SlideStatesMap = {};
  for (const [slideId, entries] of Object.entries(raw)) {
    if (!slideId || !isPlainObject(entries)) continue;
    const cleanEntries: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(entries)) {
      if (!k || v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      cleanEntries[k] = v;
    }
    if (Object.keys(cleanEntries).length > 0) {
      result[slideId] = cleanEntries;
    }
  }
  return result;
}

export function cloneJsonSafe<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

export function patchSlideStatesMap(
  prev: SlideStatesMap,
  slideId: string,
  key: string,
  value: unknown
): SlideStatesMap {
  if (!slideId || !key) return prev;
  const currentSlideState = prev[slideId] || {};
  if (Object.is(currentSlideState[key], value)) {
    return prev;
  }
  const nextSlideState: Record<string, unknown> = { ...currentSlideState };
  if (value === undefined) {
    delete nextSlideState[key];
  } else {
    nextSlideState[key] = cloneJsonSafe(value);
  }
  return {
    ...prev,
    [slideId]: nextSlideState,
  };
}

export function parsePresentationMode(initialRoute?: string): {
  mode: PresentationMode;
  sessionId: string | null;
} {
  const raw =
    initialRoute ||
    (typeof window !== 'undefined' ? window.location.search : '');
  const queryStart = raw.indexOf('?');
  const search = queryStart >= 0 ? raw.slice(queryStart).split('#')[0] : '';
  const params = new URLSearchParams(search);
  const modeParam = (params.get('mode') || '').toLowerCase();
  const sessionId = params.get('session')?.trim() || null;

  if (modeParam === 'presenter' && sessionId) {
    return { mode: 'presenter', sessionId };
  }
  if (modeParam === 'audience' && sessionId) {
    return { mode: 'audience', sessionId };
  }
  return { mode: 'normal', sessionId: null };
}

export function buildPresenterUrl(sessionId: string, slideNumber: number): string {
  if (typeof window === 'undefined') {
    return `/portfolio?mode=presenter&session=${encodeURIComponent(sessionId)}&slide=${slideNumber}#slide-${String(slideNumber).padStart(2, '0')}`;
  }
  const url = new URL('/portfolio', window.location.origin);
  url.searchParams.set('mode', 'presenter');
  url.searchParams.set('session', sessionId);
  url.searchParams.set('slide', String(slideNumber));
  url.hash = `slide-${String(slideNumber).padStart(2, '0')}`;
  return url.toString();
}

export function buildAudienceUrl(sessionId: string, slideNumber: number): string {
  if (typeof window === 'undefined') {
    return `/portfolio?mode=audience&session=${encodeURIComponent(sessionId)}&slide=${slideNumber}#slide-${String(slideNumber).padStart(2, '0')}`;
  }
  const url = new URL('/portfolio', window.location.origin);
  url.searchParams.set('mode', 'audience');
  url.searchParams.set('session', sessionId);
  url.searchParams.set('slide', String(slideNumber));
  url.hash = `slide-${String(slideNumber).padStart(2, '0')}`;
  return url.toString();
}

export function buildNormalPortfolioUrl(slideNumber: number): string {
  const padded = String(slideNumber).padStart(2, '0');
  return `/portfolio#slide-${padded}`;
}

export function getSlideInternalStepCount(slideId: string | undefined): number {
  if (slideId === 'slide-13') return 4;
  return 1;
}

export function normalizeSlideStep(slideId: string | undefined, step: number | undefined): number {
  const max = getSlideInternalStepCount(slideId) - 1;
  if (typeof step !== 'number' || !Number.isFinite(step) || max <= 0) return 0;
  return Math.max(0, Math.min(max, Math.floor(step)));
}

export function readSessionSnapshot(sessionId: string): PresenterSessionSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${SNAPSHOT_KEY_PREFIX}:${sessionId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PresenterSessionSnapshot>;
    if (
      typeof parsed.slideIndex !== 'number' ||
      typeof parsed.blackScreen !== 'boolean' ||
      typeof parsed.replayEpoch !== 'number' ||
      typeof parsed.seq !== 'number' ||
      !parsed.chapterId
    ) {
      return null;
    }
    const validStep =
      typeof parsed.slideStep === 'number' && Number.isFinite(parsed.slideStep) && parsed.slideStep >= 0
        ? Math.floor(parsed.slideStep)
        : 0;
    const validSlideStates = sanitizeSlideStates(parsed.slideStates);
    const validLightbox =
      parsed.lightbox === null || isPlainObject(parsed.lightbox) ? parsed.lightbox : null;
    return {
      sessionId,
      slideIndex: parsed.slideIndex,
      slideStep: validStep,
      chapterId: parsed.chapterId,
      blackScreen: parsed.blackScreen,
      replayEpoch: parsed.replayEpoch,
      slideStates: validSlideStates,
      lightbox: validLightbox,
      seq: parsed.seq,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writeSessionSnapshot(snapshot: PresenterSessionSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized: PresenterSessionSnapshot = {
      ...snapshot,
      slideStates: sanitizeSlideStates(snapshot.slideStates),
      lightbox:
        snapshot.lightbox === null || isPlainObject(snapshot.lightbox)
          ? cloneJsonSafe(snapshot.lightbox)
          : null,
    };
    window.localStorage.setItem(
      `${SNAPSHOT_KEY_PREFIX}:${snapshot.sessionId}`,
      JSON.stringify(normalized)
    );
  } catch {
    // Ignore storage quota or private mode restrictions safely
  }
}

export function clearSessionSnapshot(sessionId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${SNAPSHOT_KEY_PREFIX}:${sessionId}`);
    window.localStorage.removeItem(`${SYNC_KEY_PREFIX}:${sessionId}`);
  } catch {
    // Ignore safely
  }
}

export function readNotesFontSize(): number {
  if (typeof window === 'undefined') return 17;
  try {
    const raw = Number(window.localStorage.getItem(NOTES_FONT_KEY));
    if (Number.isFinite(raw) && raw >= 14 && raw <= 28) return raw;
  } catch {
    // Ignore safely
  }
  return 17;
}

export function writeNotesFontSize(size: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTES_FONT_KEY, String(Math.max(14, Math.min(28, size))));
  } catch {
    // Ignore safely
  }
}

export interface SyncTransport {
  readonly transportType: 'broadcast-channel' | 'storage-fallback';
  send: (payload: PresenterSyncPayload) => void;
  close: () => void;
}

/**
 * Dual-transport same-origin sync scoped by unique sessionId.
 * Uses BroadcastChannel as primary transport and localStorage storage events as fallback.
 * Deduplicates messages across transports and ignores own echoes.
 */
export function createPresenterSyncChannel(
  sessionId: string,
  onMessage: (payload: PresenterSyncPayload, envelope: PresenterSyncEnvelope) => void
): SyncTransport {
  const channelName = `${CHANNEL_PREFIX}:${sessionId}`;
  const storageKey = `${SYNC_KEY_PREFIX}:${sessionId}`;
  const instanceId = createId('win');
  const seenIds: string[] = [];
  const seenSet = new Set<string>();

  const recordSeen = (msgId: string): boolean => {
    if (seenSet.has(msgId)) return false;
    seenSet.add(msgId);
    seenIds.push(msgId);
    if (seenIds.length > MAX_SEEN_IDS) {
      const oldest = seenIds.shift();
      if (oldest) seenSet.delete(oldest);
    }
    return true;
  };

  const handleEnvelope = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return;
    const env = raw as Partial<PresenterSyncEnvelope>;
    if (
      env.channel !== channelName ||
      env.sessionId !== sessionId ||
      !env.msgId ||
      !env.senderId ||
      env.senderId === instanceId ||
      !env.payload
    ) {
      return;
    }
    if (!recordSeen(env.msgId)) return;
    onMessage(env.payload, env as PresenterSyncEnvelope);
  };

  let bc: BroadcastChannel | null = null;
  if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
    try {
      bc = new window.BroadcastChannel(channelName);
      bc.onmessage = (event) => handleEnvelope(event.data);
    } catch {
      bc = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey || !event.newValue) return;
    try {
      handleEnvelope(JSON.parse(event.newValue));
    } catch {
      // Ignore malformed storage entries
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  const send = (payload: PresenterSyncPayload) => {
    const envelope: PresenterSyncEnvelope = {
      channel: channelName,
      sessionId,
      msgId: createId('m'),
      senderId: instanceId,
      ts: Date.now(),
      payload,
    };

    if (bc) {
      try {
        bc.postMessage(envelope);
        return;
      } catch {
        // Fall through to storage fallback if BroadcastChannel throws
      }
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      } catch {
        // Ignore storage restrictions safely
      }
    }
  };

  const close = () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
    if (bc) {
      try {
        bc.close();
      } catch {
        // Ignore safely
      }
      bc = null;
    }
  };

  return {
    transportType: bc ? 'broadcast-channel' : 'storage-fallback',
    send,
    close,
  };
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy copy fallback
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface ScreenDetailLike {
  isPrimary?: boolean;
  availLeft?: number;
  availTop?: number;
  availWidth?: number;
  availHeight?: number;
}

interface WindowWithScreenDetails extends Window {
  getScreenDetails?: () => Promise<{ screens?: ScreenDetailLike[] }>;
}

export function supportsWindowManagementApi(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as WindowWithScreenDetails).getScreenDetails === 'function';
}

/**
 * Optional progressive enhancement using Window Management API to open or position
 * Audience View on a secondary monitor when permitted by the user.
 */
export async function getSecondaryScreenFeatures(): Promise<{
  found: boolean;
  features: string;
}> {
  if (!supportsWindowManagementApi()) {
    return { found: false, features: 'popup=yes,width=1280,height=720' };
  }
  try {
    const details = await (window as WindowWithScreenDetails).getScreenDetails?.();
    const secondary = details?.screens?.find((s) => s && !s.isPrimary);
    if (
      secondary &&
      typeof secondary.availLeft === 'number' &&
      typeof secondary.availTop === 'number' &&
      typeof secondary.availWidth === 'number' &&
      typeof secondary.availHeight === 'number'
    ) {
      return {
        found: true,
        features: `popup=yes,left=${Math.round(secondary.availLeft)},top=${Math.round(secondary.availTop)},width=${Math.round(secondary.availWidth)},height=${Math.round(secondary.availHeight)}`,
      };
    }
    return { found: false, features: 'popup=yes,width=1280,height=720' };
  } catch {
    return { found: false, features: 'popup=yes,width=1280,height=720' };
  }
}
