import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { SellerCenterStoreData } from '../../src/lib/sellerCenterTypes.ts';
import {
  getKVCredentials,
  isVercelRuntime,
  kvCommand,
} from '../editorial/persistenceStore.ts';
import { getLiveStorageHealth } from './storage.ts';

const KV_SELLER_CENTER_KEY = 'sobatbunda:seller-center:v1';

let customTestDir: string | null = null;
let storeMutex: Promise<void> = Promise.resolve();

export function setSellerCenterStoreDirForTests(dirPath: string | null): void {
  customTestDir = dirPath;
}

function resolvePaths(): { baseDir: string; storeFile: string } {
  const baseDir = customTestDir
    ? path.resolve(customTestDir)
    : path.resolve(process.cwd(), '.data', 'live-chronicle');
  return {
    baseDir,
    storeFile: path.join(baseDir, 'seller-center-store.json'),
  };
}

function createEmptyStore(): SellerCenterStoreData {
  return {
    version: 1,
    evidence: [],
    updatedAtIso: new Date().toISOString(),
  };
}

function normalizeStore(raw: unknown): SellerCenterStoreData {
  if (!raw || typeof raw !== 'object') return createEmptyStore();
  const parsed = raw as Partial<SellerCenterStoreData>;
  return {
    version: 1,
    evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
    updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
  };
}

function shouldUseKV(): boolean {
  if (customTestDir) return false;
  return getKVCredentials().configured;
}

function ensureStorageReady(): void {
  if (customTestDir) return;
  const health = getLiveStorageHealth();
  if (!health.ready) {
    const err = new Error(health.notes) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'STORAGE_UNCONFIGURED';
    throw err;
  }
}

export async function withSellerCenterLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const prev = storeMutex;
  storeMutex = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function readSellerCenterStore(): Promise<SellerCenterStoreData> {
  if (isVercelRuntime() && !customTestDir && !shouldUseKV()) {
    return createEmptyStore();
  }

  if (shouldUseKV()) {
    const raw = await kvCommand(['GET', KV_SELLER_CENTER_KEY]);
    if (!raw) return createEmptyStore();
    try {
      return normalizeStore(typeof raw === 'string' ? JSON.parse(raw) : raw);
    } catch {
      return createEmptyStore();
    }
  }

  const { baseDir, storeFile } = resolvePaths();
  if (!storeFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid Seller Center store path');
  }
  try {
    const raw = await fs.readFile(storeFile, 'utf8');
    return normalizeStore(JSON.parse(raw));
  } catch (err: any) {
    if (err?.code === 'ENOENT') return createEmptyStore();
    throw err;
  }
}

export async function writeSellerCenterStore(store: SellerCenterStoreData): Promise<void> {
  ensureStorageReady();
  store.updatedAtIso = new Date().toISOString();

  if (shouldUseKV()) {
    await kvCommand(['SET', KV_SELLER_CENTER_KEY, JSON.stringify(store)]);
    return;
  }

  const { baseDir, storeFile } = resolvePaths();
  if (!storeFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid Seller Center store path');
  }
  await fs.mkdir(baseDir, { recursive: true });
  const tmpFile = path.join(baseDir, `seller-center.${crypto.randomBytes(6).toString('hex')}.tmp`);
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmpFile, storeFile);
}

export async function mutateSellerCenterStore<T>(
  updater: (store: SellerCenterStoreData) => Promise<T> | T
): Promise<T> {
  ensureStorageReady();
  return withSellerCenterLock(async () => {
    const store = await readSellerCenterStore();
    const result = await updater(store);
    await writeSellerCenterStore(store);
    return result;
  });
}
