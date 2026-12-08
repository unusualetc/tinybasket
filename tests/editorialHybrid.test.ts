import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  convertNotionBlocksToHtml,
  isExpiringNotionFileUrl,
  isNotionPagePubliclyEligible,
  isPrivateNotionBlock,
} from '../src/lib/notion.ts';
import { redactSecrets } from '../server/editorial/articleGenerator.ts';
import {
  findMissedScheduleDates,
  runDailyAutoPublish,
  runEditorialWorkflowAction,
} from '../server/editorial/dailyPublisher.ts';
import {
  processHumanManuscriptWithAI,
  validateCoverImageSafely,
} from '../server/editorial/editorialProcessor.ts';
import {
  buildVerifiedLinkCatalog,
  validateAndSanitizeInternalLinks,
} from '../server/editorial/internalLinkRegistry.ts';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import {
  acquireManuscriptProcessingLock,
  assessManuscriptInfraRecoveryEligibility,
  buildChunkedNotionRichText,
  buildPrivateNotionArchiveBlocks,
  isManuscriptStaleEditing,
  parseNotionPageToManuscript,
  preserveOriginalManuscript,
  PRIORITY_INFRA_RECOVERY_PAGE_IDS,
  releaseManuscriptProcessingLock,
  restoreOriginalManuscript,
  updateNotionManuscriptPage,
} from '../server/editorial/manuscriptStore.ts';
import {
  countPublishedHumanArticles,
  getScheduleOccupancy,
  isHeldDraftBlockingSchedule,
  isHybridAutoPublishEnabled,
  isHybridEditorialEnabled,
  isSummaryPubliclyPublished,
  MIN_APPROVED_HUMAN_PUBLICATIONS_FOR_AUTO_PUBLISH,
  type AutomationRunLog,
  type ExistingArticleSummary,
} from '../server/editorial/persistenceStore.ts';
import {
  assessPediatricMedicalRisk,
  countEditorialBodyWords,
  evaluateHybridEditorialSafetyAndQC,
} from '../server/editorial/qualityControl.ts';
import {
  classifyReferenceFetchFailure,
  fetchHttpsWithPinnedDns,
  isPrivateOrReservedIp,
  resolvePinnedDnsLookupCallback,
  runReadOnlyReferenceVerifierDiagnostic,
  validateReferenceUrlSafety,
  verifyExternalReferencesSafely,
} from '../server/editorial/referenceVerifier.ts';
import { analyzeLegacyNotionPages } from '../scripts/auditLegacyNotionStatuses.ts';
import {
  buildSchemaMigrationPlan,
  evaluateBackfillCandidate,
} from '../scripts/migrateNotionEditorialSchema.ts';

const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data', 'editorial-store.json');
let localStoreBackup: string | null = null;
let hadLocalStore = false;

await fs
  .readFile(LOCAL_STORE_PATH, 'utf-8')
  .then((raw) => {
    hadLocalStore = true;
    localStoreBackup = raw;
  })
  .catch(() => {
    hadLocalStore = false;
  });

after(async () => {
  if (hadLocalStore && localStoreBackup !== null) {
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(LOCAL_STORE_PATH, localStoreBackup, 'utf-8');
  } else {
    await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

function makeLongParagraphs(wordTarget = 620): string[] {
  const sentence =
    'Pemberian MPASI bergizi seimbang untuk si kecil membantu memenuhi kebutuhan zat besi, protein hewani, asam lemak esensial, dan vitamin harian sesuai pedoman resmi IDAI serta WHO agar Bunda lebih tenang mendampingi tumbuh kembang optimal di rumah. ';
  const paras: string[] = [];
  let words = 0;
  while (words < wordTarget) {
    const chunk = sentence.repeat(3).trim();
    paras.push(chunk);
    words += chunk.split(/\s+/).length;
  }
  return paras;
}

function makeNotionPage(params: {
  id: string;
  title: string;
  slug?: string;
  status?: string;
  editorialStatus?: string;
  contentSource?: string;
  author?: string;
  coverUrl?: string;
  targetPublishDate?: string;
  scheduledDate?: string;
  focusKeyword?: string;
  lastEditedTime?: string;
}) {
  return {
    id: params.id,
    created_time: '2026-12-01T02:00:00.000Z',
    last_edited_time: params.lastEditedTime || '2026-12-05T02:00:00.000Z',
    properties: {
      Title: { title: params.title ? [{ plain_text: params.title }] : [] },
      Slug: { rich_text: params.slug ? [{ plain_text: params.slug }] : [] },
      Category: { select: { name: 'Nutrisi Bayi' } },
      Tags: { multi_select: [{ name: 'MPASI' }, { name: 'Protein Hewani' }] },
      Status: params.status ? { select: { name: params.status } } : { select: null },
      ...(params.editorialStatus
        ? { 'Editorial Status': { select: { name: params.editorialStatus } } }
        : {}),
      ...(params.contentSource
        ? { 'Content Source': { select: { name: params.contentSource } } }
        : {}),
      Author: { rich_text: params.author ? [{ plain_text: params.author }] : [] },
      ...(params.coverUrl ? { 'Cover Image': { url: params.coverUrl } } : {}),
      ...(params.targetPublishDate
        ? { 'Target Publish Date': { date: { start: params.targetPublishDate } } }
        : {}),
      ...(params.scheduledDate
        ? { 'Scheduled Date': { date: { start: params.scheduledDate } } }
        : {}),
      'Focus Keyword': {
        rich_text: [{ plain_text: params.focusKeyword || 'mpasi protein hewani bayi' }],
      },
      'SEO Title': {
        rich_text: [{ plain_text: `${params.title} — SobatBunda`.slice(0, 68) }],
      },
      'SEO Description': {
        rich_text: [
          {
            plain_text:
              'Panduan lengkap mpasi protein hewani bayi untuk Bunda agar asupan zat besi dan nutrisi harian si kecil terpenuhi optimal setiap hari.',
          },
        ],
      },
    },
  };
}

function makeHealthyBlocks(includeRefs = true): Array<Record<string, any>> {
  const paras = makeLongParagraphs(580);
  const blocks: Array<Record<string, any>> = [
    {
      id: 'blk-h2-1',
      type: 'heading_2',
      heading_2: { rich_text: [{ type: 'text', plain_text: 'Pentingnya Protein Hewani untuk MPASI Si Kecil' }] },
    },
    ...paras.slice(0, 4).map((p, idx) => ({
      id: `blk-p-1-${idx}`,
      type: 'paragraph',
      paragraph: { rich_text: [{ type: 'text', plain_text: p }] },
    })),
    {
      id: 'blk-h2-2',
      type: 'heading_2',
      heading_2: { rich_text: [{ type: 'text', plain_text: 'Panduan Penyajian Aman Sesuai Usia Bayi' }] },
    },
    ...paras.slice(4).map((p, idx) => ({
      id: `blk-p-2-${idx}`,
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            plain_text:
              idx === 0
                ? `${p} Bunda juga bisa mengenalkan variasi rasa lewat `
                : p,
          },
          ...(idx === 0
            ? [
                {
                  type: 'text',
                  plain_text: 'Abon Bayi Ayam Kampung SobatBunda',
                  href: '/product/abon-ayam',
                },
              ]
            : []),
        ],
      },
    })),
  ];

  if (includeRefs) {
    blocks.push({
      id: 'blk-ref-1',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            plain_text: 'Referensi IDAI MPASI Resmi',
            href: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
          },
        ],
      },
    });
  }
  return blocks;
}

function makeMockEditedJson(overrides?: Record<string, any>): string {
  const paras = makeLongParagraphs(650);
  const firstHalf = paras.slice(0, Math.ceil(paras.length / 2));
  const secondHalf = paras.slice(Math.ceil(paras.length / 2));
  return JSON.stringify({
    title: 'Panduan Protein Hewani Harian untuk MPASI Sehat Si Kecil',
    slug: 'panduan-protein-hewani-harian-mpasi-sehat',
    category: 'Nutrisi Bayi',
    tags: ['Nutrisi Bayi', 'Protein Hewani', 'MPASI'],
    focusKeyword: 'mpasi protein hewani bayi',
    seoTitle: 'Panduan MPASI Protein Hewani Bayi Bergizi — SobatBunda',
    seoDescription:
      'Pelajari panduan mpasi protein hewani bayi yang aman dan bergizi untuk membantu Bunda memenuhi kebutuhan zat besi si kecil sejak usia 6 bulan.',
    excerpt:
      'Panduan praktis mpasi protein hewani bayi membantu Bunda menyajikan hidangan lezat kaya zat besi sejak hari pertama makan.',
    coverImageKey: 'nutrisi_besi',
    coverImageAlt: 'Semangkuk MPASI hangat bernutrisi dengan protein hewani untuk bayi',
    highlightedTip:
      'Sajikan sumber protein hewani sejak hari pertama MPASI agar cadangan zat besi bayi tetap terjaga dan dukung tumbuh kembang otak optimal.',
    tagsCount: undefined,
    sections: [
      {
        headingH2: 'Mengapa Protein Hewani Krusial Sejak Awal MPASI?',
        paragraphs: firstHalf,
      },
      {
        headingH2: 'Cara Praktis Menyajikan Lauk Tabur MPASI di Rumah',
        paragraphs: [
          `${secondHalf[0] || paras[0]} Bunda dapat memadukan menu hangat dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> atau membaca panduan <a href="/shop">katalog lauk tabur MPASI</a>.`,
          ...secondHalf.slice(1),
        ],
      },
    ],
    closingQuote: 'Setiap suapan protein berkualitas adalah bekal tumbuh kembang terbaik bagi si kecil.',
    references: [
      {
        title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
        organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
    aiEditSummary: 'Merapikan struktur heading H2, ejaan EYD, serta optimasi meta SEO dan internal link.',
    medicalRiskLevel: 'Low',
    medicalRiskReasons: [],
    editorialConcerns: [],
    ...overrides,
  });
}

function makeMockAiFallbackFromPrompt(contents: string, slugOverride: string): string {
  const kwMatch = contents.match(/Focus Keyword:\s*"([^"]+)"/i);
  const focusKeyword = kwMatch?.[1] || 'mpasi protein hewani bayi';
  const capitalizedKw = focusKeyword.charAt(0).toUpperCase() + focusKeyword.slice(1);
  const paras = makeLongParagraphs(650);
  return makeMockEditedJson({
    title: `${capitalizedKw}: Panduan Praktis Bunda`,
    slug: slugOverride,
    focusKeyword,
    seoTitle: `${capitalizedKw} — SobatBunda`.slice(0, 68),
    seoDescription: `Pelajari ${focusKeyword} dengan aman dan bergizi seimbang agar tumbuh kembang si kecil berjalan optimal setiap hari bersama Bunda.`,
    excerpt: `Panduan ${focusKeyword} membantu Bunda menyiapkan sajian harian penuh nutrisi tepercaya untuk si kecil.`,
    sections: [
      {
        headingH2: `Memahami ${capitalizedKw} untuk Si Kecil`,
        paragraphs: [
          `Dalam membahas ${focusKeyword}, Bunda perlu memperhatikan keseimbangan nutrisi harian, variasi bahan segar, dan jadwal makan yang konsisten di meja makan keluarga.`,
          ...paras.slice(0, 3),
        ],
      },
      {
        headingH2: 'Langkah Praktis Penyajian Harian di Rumah',
        paragraphs: [
          `${paras[3]} Bunda dapat memadukan menu hangat dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> atau mengunjungi <a href="/shop">katalog lauk tabur MPASI</a>.`,
          ...paras.slice(4),
        ],
      },
    ],
  });
}

test('1 & 2. Fail-closed public filtering blocks empty Status, private Editorial Status, and strips private archive blocks', () => {
  const emptyStatusPage = makeNotionPage({
    id: 'page-empty-status',
    title: 'Draft Tanpa Status',
    slug: 'draft-tanpa-status',
  });
  assert.equal(isNotionPagePubliclyEligible(emptyStatusPage), false);

  const privateStates = [
    'Draft - Manual Input',
    'Ready for AI Edit',
    'Editing in Progress',
    'Pending Editorial Review',
    'Ready to Publish',
    'QC Failed / Revision Needed',
    'Medical Hold',
    'Archived / Rejected',
  ];

  for (const edStatus of privateStates) {
    const leakyPage = makeNotionPage({
      id: `page-${edStatus}`,
      title: `Artikel ${edStatus}`,
      status: 'Published',
      editorialStatus: edStatus,
    });
    assert.equal(
      isNotionPagePubliclyEligible(leakyPage),
      false,
      `Editorial Status "${edStatus}" MUST NEVER be publicly eligible`
    );
  }

  const trulyPublished = makeNotionPage({
    id: 'page-pub',
    title: 'Artikel Terbit Resmi',
    status: 'Published',
    editorialStatus: 'Published',
  });
  assert.equal(isNotionPagePubliclyEligible(trulyPublished), true);

  const archiveBlock = {
    type: 'callout',
    callout: { rich_text: [{ plain_text: '[Arsip Naskah Asli — JANGAN UBAH] Konten rahasia' }] },
  };
  assert.equal(isPrivateNotionBlock(archiveBlock), true);

  const rendered = convertNotionBlocksToHtml([
    { type: 'paragraph', paragraph: { rich_text: [{ plain_text: 'Paragraf publik aman.' }] } },
    archiveBlock,
    { type: 'toggle', toggle: { rich_text: [{ plain_text: '[Editorial Archive] Catatan internal' }] } },
  ]);
  assert.ok(rendered.includes('Paragraf publik aman.'));
  assert.equal(rendered.includes('Arsip Naskah Asli'), false);
  assert.equal(rendered.includes('Editorial Archive'), false);
});

test('3. Occupancy hardening ensures unfinished human drafts, Medical Hold, and Target Publish Date never block daily slots or backlog catch-up', async () => {
  const mockCatalog: ExistingArticleSummary[] = [
    {
      id: 'human-draft-1',
      title: 'Draft Manual Bunda',
      slug: 'draft-manual-bunda',
      status: 'Draft',
      editorialStatus: 'Draft - Manual Input',
      contentSource: 'Human Written',
      targetPublishDate: '2026-12-04',
      publishedDate: '',
      scheduledDate: '2026-12-04',
      tags: ['Tips Bunda'],
      plainExcerpt: 'Draft manual',
      source: 'notion',
    },
    {
      id: 'human-hold-1',
      title: 'Artikel Medical Hold',
      slug: 'artikel-medical-hold',
      status: 'Draft',
      editorialStatus: 'Medical Hold',
      contentSource: 'Human + AI Edited',
      publishedDate: '',
      scheduledDate: '2026-12-05',
      tags: ['Nutrisi Bayi'],
      plainExcerpt: 'Hold',
      source: 'notion',
    },
    {
      id: 'pub-dec-3',
      title: 'Artikel Terbit Resmi',
      slug: 'artikel-terbit-resmi',
      status: 'Published',
      editorialStatus: 'Published',
      publishedDate: '2026-12-03',
      scheduledDate: '2026-12-03',
      tags: ['Tips Bunda'],
      plainExcerpt: 'Terbit',
      source: 'notion',
    },
  ];

  assert.equal(isSummaryPubliclyPublished(mockCatalog[0]), false);
  assert.equal(isSummaryPubliclyPublished(mockCatalog[1]), false);
  assert.equal(isHeldDraftBlockingSchedule(mockCatalog[0]), false);
  assert.equal(isHeldDraftBlockingSchedule(mockCatalog[1]), false);

  const occupancy = await getScheduleOccupancy({ catalog: mockCatalog, logs: [] });
  assert.equal(occupancy.completed.has('2026-12-03'), true);
  assert.equal(occupancy.completed.has('2026-12-04'), false);
  assert.equal(occupancy.heldDrafts.has('2026-12-04'), false);
  assert.equal(occupancy.heldDrafts.has('2026-12-05'), false);

  const missed = findMissedScheduleDates({
    todayWIB: '2026-12-06',
    completedSchedules: occupancy.completed,
    heldDrafts: occupancy.heldDrafts,
    includeTodayIfAfter8WIB: false,
  });
  assert.ok(missed.includes('2026-12-04'));
  assert.ok(missed.includes('2026-12-05'));
});

test('4. Priority 1 Ready to Publish human manuscript fills today slot, skips AI generation, and preserves Bidan Sari author', async () => {
  const readyPage = makeNotionPage({
    id: 'ms-ready-pub-1',
    title: 'Pentingnya Protein Hewani Sejak MPASI Pertama Menurut Ahli Gizi',
    slug: 'pentingnya-protein-hewani-mpasi-pertama',
    status: 'Draft',
    editorialStatus: 'Ready to Publish',
    contentSource: 'Human Written',
    author: 'Bidan Sari',
    coverUrl: 'https://images.unsplash.com/photo-1766375888258-da3f1638009c',
  });

  let geminiCalledCount = 0;
  let updatedProperties: Record<string, any> | null = null;
  const snapshots = new Map();
  const locks = new Map();

  const res = await runDailyAutoPublish({
    ignoreToggle: true,
    ignoreDailyLock: true,
    skipBacklogRecovery: true,
    _testHooks: {
      hybridEnabledOverride: true,
      nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
      deployHookFn: async () => false,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => {
          geminiCalledCount++;
          return { text: '{}' };
        },
      },
      editorialHooks: {
        skipLiveNetworkChecks: true,
      },
      manuscriptHooks: {
        fetchNotionPagesFn: async () => [readyPage],
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
        fetchSchemaFn: async () => ({}),
        updateNotionPageFn: async ({ properties }) => {
          updatedProperties = properties;
          return { ok: true, status: 200 };
        },
        snapshotStore: snapshots,
        lockStore: locks,
      },
    },
  });

  assert.equal(res.ok, true);
  assert.equal(res.status, 'published');
  assert.equal(res.editorialAction, 'publish_ready_manuscript');
  assert.equal(res.contentSource, 'Human Written');
  assert.equal(res.article?.author, 'Bidan Sari');
  assert.equal(geminiCalledCount, 0, 'AI generation MUST be skipped when Ready to Publish fills today');
  assert.equal(updatedProperties?.['Editorial Status']?.select?.name, 'Published');
  assert.equal(updatedProperties?.['Scheduled Date']?.date?.start, '2026-12-06');
  assert.equal(updatedProperties?.['Published Date']?.date?.start, '2026-12-06');
});

test('5. Ready for AI Edit routes to Pending Editorial Review when HYBRID_AUTO_PUBLISH_ENABLED=false and advances to Ready to Publish (no early publish) when zero-touch is active for a future date', async () => {
  const futureHumanPage = makeNotionPage({
    id: 'ms-future-1',
    title: 'Persiapan Menu MPASI Tinggi Zat Besi Minggu Depan',
    slug: 'persiapan-menu-mpasi-tinggi-zat-besi',
    status: 'Draft',
    editorialStatus: 'Ready for AI Edit',
    contentSource: 'Human Written',
    author: 'Bidan Sari',
    targetPublishDate: '2026-12-20',
  });

  // 5a. Manual approval mode (HYBRID_AUTO_PUBLISH_ENABLED=false): stops at Pending Editorial Review
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'false';
  const supervisedUpdates: Array<Record<string, any>> = [];
  const resSupervised = await runDailyAutoPublish({
    ignoreToggle: true,
    ignoreDailyLock: true,
    skipBacklogRecovery: true,
    _testHooks: {
      hybridEnabledOverride: true,
      nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
      deployHookFn: async () => false,
      persistFn: async (_article, targetStatus) => ({
        success: true,
        storageTarget: 'notion',
        notionPageId: `ai-fallback-${targetStatus}`,
      }),
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }) => {
          if (contents.includes('ISI NASKAH ASLI')) {
            return { text: makeMockEditedJson() };
          }
          return {
            text: makeMockAiFallbackFromPrompt(contents, 'panduan-mpasi-harian-ai-fallback-seimbang'),
          };
        },
      },
      editorialHooks: {
        skipLiveNetworkChecks: true,
      },
      manuscriptHooks: {
        fetchNotionPagesFn: async () => [futureHumanPage],
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
        fetchSchemaFn: async () => ({}),
        updateNotionPageFn: async ({ properties }) => {
          supervisedUpdates.push(properties);
          return { ok: true, status: 200 };
        },
        appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
        deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
        snapshotStore: new Map(),
        lockStore: new Map(),
      },
    },
  });

  const lastSupervisedPatch = supervisedUpdates[supervisedUpdates.length - 1];
  assert.equal(lastSupervisedPatch?.['Editorial Status']?.select?.name, 'Pending Editorial Review');
  assert.equal(lastSupervisedPatch?.['Status']?.select?.name, 'Draft');
  assert.equal(lastSupervisedPatch?.['Scheduled Date'], undefined);
  assert.equal(resSupervised.editorialAction, 'ai_fallback_generate', 'Open today slot falls through to Priority 3 AI article');

  // 5b. Zero-touch active (HYBRID_AUTO_PUBLISH_ENABLED=true): future Target Publish Date advances to Ready to Publish without early publish
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';
  const autoUpdates: Array<Record<string, any>> = [];
  const resAuto = await runDailyAutoPublish({
    ignoreToggle: true,
    ignoreDailyLock: true,
    skipBacklogRecovery: true,
    _testHooks: {
      hybridEnabledOverride: true,
      nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
      deployHookFn: async () => false,
      persistFn: async (_article, targetStatus) => ({
        success: true,
        storageTarget: 'notion',
        notionPageId: `ai-fallback-auto-${targetStatus}`,
      }),
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }) => {
          if (contents.includes('ISI NASKAH ASLI')) {
            return { text: makeMockEditedJson() };
          }
          return {
            text: makeMockAiFallbackFromPrompt(contents, 'panduan-mpasi-harian-ai-auto-seimbang'),
          };
        },
      },
      editorialHooks: {
        skipLiveNetworkChecks: true,
      },
      manuscriptHooks: {
        fetchNotionPagesFn: async () => [futureHumanPage],
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
        fetchSchemaFn: async () => ({}),
        updateNotionPageFn: async ({ properties }) => {
          autoUpdates.push(properties);
          return { ok: true, status: 200 };
        },
        appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
        deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
        snapshotStore: new Map(),
        lockStore: new Map(),
      },
    },
  });

  if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
  else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;

  const finalAutoPatch = autoUpdates[autoUpdates.length - 1];
  assert.equal(finalAutoPatch?.['Editorial Status']?.select?.name, 'Ready to Publish');
  assert.equal(finalAutoPatch?.['Status']?.select?.name, 'Draft');
  assert.equal(finalAutoPatch?.['Scheduled Date'], undefined, 'Future Ready to Publish MUST NOT get today Scheduled Date early');
  assert.equal(resAuto.editorialAction, 'ai_fallback_generate');
});

test('6. Deterministic Pediatric Safety Gate always triggers Medical Hold even if AI returns Low risk', () => {
  const baseParams = {
    excerpt: 'Panduan makanan bayi 7 bulan di rumah.',
    category: 'Nutrisi Bayi',
    references: [
      {
        title: 'MPASI IDAI',
        organization: 'IDAI',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
    aiRiskAssessment: { level: 'Low' as const, reasons: [] },
  };

  // Honey < 12 months
  const honeyRisk = assessPediatricMedicalRisk({
    ...baseParams,
    title: 'Cara Memberi Madu untuk Bayi 7 Bulan Penambah Nafsu Makan',
    contentHtml: '<p>Untuk bayi usia 7 bulan yang sedang batuk, Bunda boleh memberikan satu sendok teh madu murni agar cepat pulih.</p>',
  });
  assert.equal(honeyRisk.requiresMedicalHold, true);
  assert.equal(honeyRisk.level, 'High');

  // Choking hazard unwarned
  const chokeRisk = assessPediatricMedicalRisk({
    ...baseParams,
    title: 'Camilan Kacang Utuh dan Anggur Utuh untuk Bayi',
    contentHtml: '<p>Berikan anggur utuh segar sebagai finger food praktis untuk bayi belajar menggenggam.</p>',
  });
  assert.equal(chokeRisk.requiresMedicalHold, true);

  // Therapeutic cure claim
  const cureRisk = assessPediatricMedicalRisk({
    ...baseParams,
    title: 'Menu Ajaib Menyembuhkan Stunting dalam Dua Minggu',
    contentHtml: '<p>Resep sup spesial ini terbukti dapat menyembuhkan stunting serta menyembuhkan alergi susu secara permanen.</p>',
  });
  assert.equal(cureRisk.requiresMedicalHold, true);

  // Supplement dosing
  const dosingRisk = assessPediatricMedicalRisk({
    ...baseParams,
    title: 'Cara Mengatur Dosis Suplemen Zat Besi Harian Bayi',
    contentHtml: '<p>Berikan dosis suplemen sebanyak 5 mg/kg berat badan setiap pagi tanpa perlu periksa dokter terlebih dahulu.</p>',
  });
  assert.equal(dosingRisk.requiresMedicalHold, true);
});

test('7. Incomplete manual draft (< 250 words) triggers QC Failed / Revision Needed without calling Gemini', async () => {
  const shortPage = makeNotionPage({
    id: 'ms-short-1',
    title: 'Draft Singkat Belum Lengkap',
    slug: 'draft-singkat-belum-lengkap',
    editorialStatus: 'Ready for AI Edit',
    author: '',
  });
  const shortBlocks = [
    {
      id: 'blk-short-1',
      type: 'paragraph',
      paragraph: { rich_text: [{ type: 'text', plain_text: 'Ini catatan singkat untuk MPASI 6 bulan.' }] },
    },
  ];
  const ms = parseNotionPageToManuscript(shortPage, shortBlocks);
  assert.equal(ms.author, 'Tim Editorial SobatBunda');

  let aiInvoked = false;
  const result = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        generateContentFn: async () => {
          aiInvoked = true;
          return { text: makeMockEditedJson() };
        },
      },
    },
  });

  assert.equal(aiInvoked, false, 'Gemini MUST NOT be called to pad short incomplete manuscripts');
  assert.equal(result.geminiCalled, false);
  assert.equal(result.outcome, 'qc_failed_revision_needed');
  assert.equal(result.targetEditorialStatus, 'QC Failed / Revision Needed');
  assert.equal(result.qcStatus, 'Failed');
  assert.ok(result.reviewNotes.some((n) => n.includes('terlalu pendek')));
});

test('8. Immutable manuscript preservation, >4,000-char lossless restoration, and non-destructive staged block update', async () => {
  const longText = 'Isi asli naskah tim SobatBunda yang sangat panjang tentang gizi bayi. '.repeat(80);
  assert.ok(longText.length > 4000);

  const chunks = buildChunkedNotionRichText(longText);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.text.content.length <= 1900));

  const page = makeNotionPage({
    id: 'ms-long-1',
    title: 'Naskah Panjang Asli Bunda',
    slug: 'naskah-panjang-asli-bunda',
    editorialStatus: 'Ready for AI Edit',
    author: 'Bidan Sari',
  });
  const blocks = [{ id: 'old-blk-1', type: 'paragraph', paragraph: { rich_text: [{ plain_text: longText }] } }];
  const ms = parseNotionPageToManuscript(page, blocks);

  const snapshots = new Map();
  const preserved = await preserveOriginalManuscript(ms, {
    _testHooks: { snapshotStore: snapshots },
  });
  assert.equal(preserved.preserved, true);
  assert.equal(preserved.checksumVerified, true);

  const restored = await restoreOriginalManuscript(ms.pageId, {
    _testHooks: { snapshotStore: snapshots },
  });
  assert.equal(restored.restored, true);
  assert.equal(restored.snapshot?.originalContentPlain, longText.trim());
  assert.equal(restored.snapshot?.author, 'Bidan Sari');

  // Non-destructive guard: if append fails, ZERO old blocks may be deleted!
  let deletedCount = 0;
  const failedStaged = await updateNotionManuscriptPage({
    manuscript: ms,
    editorialStatus: 'Pending Editorial Review',
    preserveSnapshot: preserved.snapshot,
    replacementBlocks: [{ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: 'Baru' } }] } }],
    _testHooks: {
      fetchSchemaFn: async () => ({}),
      fetchNotionBlocksFn: async () => blocks,
      appendNotionBlocksFn: async () => ({ ok: false, status: 503, error: 'Notion append outage' }),
      deleteNotionBlockFn: async () => {
        deletedCount++;
        return { ok: true, status: 200 };
      },
      updateNotionPageFn: async () => ({ ok: true, status: 200 }),
    },
  });

  assert.equal(failedStaged.ok, false);
  assert.equal(deletedCount, 0, 'Original blocks MUST remain untouched when appending new blocks fails');
});

test('9. Per-manuscript lock prevents duplicate execution and stale Editing in Progress detection works cleanly', async () => {
  const locks = new Map();
  const l1 = await acquireManuscriptProcessingLock('page-concurrent-1', {
    _testHooks: { lockStore: locks },
  });
  assert.equal(l1.locked, true);

  const l2 = await acquireManuscriptProcessingLock('page-concurrent-1', {
    _testHooks: { lockStore: locks },
  });
  assert.equal(l2.locked, false);

  await releaseManuscriptProcessingLock('page-concurrent-1', l1.ownerToken, {
    _testHooks: { lockStore: locks },
  });
  const l3 = await acquireManuscriptProcessingLock('page-concurrent-1', {
    _testHooks: { lockStore: locks },
  });
  assert.equal(l3.locked, true);

  const nowMs = Date.parse('2026-12-06T01:30:00.000Z');
  assert.equal(
    isManuscriptStaleEditing(
      { editorialStatus: 'Editing in Progress', lastEditedTime: '2026-12-06T01:00:00.000Z' },
      nowMs
    ),
    true
  );
  assert.equal(
    isManuscriptStaleEditing(
      { editorialStatus: 'Editing in Progress', lastEditedTime: '2026-12-06T01:25:00.000Z' },
      nowMs
    ),
    false
  );
});

test('10. Error isolation: Priority 2 Gemini failure rolls back manuscript status and leaves Priority 3 AI fallback unblocked', async () => {
  const brokenHumanPage = makeNotionPage({
    id: 'ms-err-iso-1',
    title: 'Naskah Terdampak Gangguan Gemini Sementara',
    slug: 'naskah-terdampak-gangguan',
    editorialStatus: 'Ready for AI Edit',
    author: 'Ahli Gizi Dina',
  });

  const patchedStatuses: string[] = [];
  const snapshots = new Map();
  const locks = new Map();
  let callIdx = 0;

  const res = await runDailyAutoPublish({
    ignoreToggle: true,
    ignoreDailyLock: true,
    skipBacklogRecovery: true,
    _testHooks: {
      hybridEnabledOverride: true,
      nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
      deployHookFn: async () => false,
      persistFn: async () => ({ success: true, storageTarget: 'notion', notionPageId: 'fallback-ai-page' }),
      gemini: {
        skipLiveVerification: true,
        sleepFn: async () => undefined,
        generateContentFn: async ({ contents }) => {
          callIdx++;
          if (contents.includes('ISI NASKAH ASLI')) {
            const err: any = new Error('HTTP 503 Unavailable');
            err.status = 503;
            throw err;
          }
          return {
            text: makeMockAiFallbackFromPrompt(contents, 'panduan-mpasi-tinggi-zat-besi-ai-fallback'),
          };
        },
      },
      editorialHooks: { skipLiveNetworkChecks: true },
      manuscriptHooks: {
        fetchNotionPagesFn: async () => [brokenHumanPage],
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
        fetchSchemaFn: async () => ({}),
        updateNotionPageFn: async ({ properties }) => {
          const st = properties?.['Editorial Status']?.select?.name;
          if (st) patchedStatuses.push(st);
          return { ok: true, status: 200 };
        },
        snapshotStore: snapshots,
        lockStore: locks,
      },
    },
  });

  assert.ok(callIdx >= 2);
  assert.deepEqual(patchedStatuses, ['Editing in Progress', 'Ready for AI Edit']);
  assert.equal(res.ok, true);
  assert.equal(res.status, 'published');
  assert.equal(res.editorialAction, 'ai_fallback_generate');
  assert.equal(res.contentSource, 'AI Generated');
});

test('11. Verified internal linking rejects broken, draft, self, hash, and <8M Kremesan links while preserving readable anchor text', () => {
  const catalog = buildVerifiedLinkCatalog(
    [
      {
        id: 'pub-1',
        title: 'Panduan Zat Besi Bayi',
        slug: 'panduan-zat-besi-bayi',
        status: 'Published',
        editorialStatus: 'Published',
        publishedDate: '2026-12-01',
        tags: ['Nutrisi Bayi'],
        plainExcerpt: 'Ok',
        source: 'notion',
      },
      {
        id: 'draft-1',
        title: 'Naskah Draft Hold',
        slug: 'naskah-draft-hold',
        status: 'Draft',
        editorialStatus: 'Medical Hold',
        publishedDate: '',
        tags: ['Nutrisi Bayi'],
        plainExcerpt: 'Hold',
        source: 'notion',
      },
    ],
    'artikel-usia-6-bulan'
  );

  const html = `
    <p>Baca <a href="/artikel/panduan-zat-besi-bayi">panduan zat besi</a> dan <a href="/artikel/naskah-draft-hold">artikel draft tersembunyi</a>.</p>
    <p>Coba <a href="/product/abon-ayam">Abon Ayam 6M+</a>, hindari <a href="/product/kremesan-ikan-kembung">Kremesan 8M+</a> pada bayi 6 bulan, jangan klik <a href="/product/produk-palsu">produk palsu</a> atau <a href="/artikel/artikel-usia-6-bulan">self link ini</a> maupun <a href="/shop#bagian-atas">hash link</a>.</p>
    <p>Duplikat <a href="/artikel/panduan-zat-besi-bayi">link duplikat</a> dan <a href="/shop">katalog lengkap</a> dan <a href="/shop/paket">paket hemat</a>.</p>
  `;

  const checked = validateAndSanitizeInternalLinks({
    html,
    catalog,
    currentSlug: 'artikel-usia-6-bulan',
    targetAgeMonths: 6,
    maxTotalLinks: 5,
    maxCommercialLinks: 2,
  });

  assert.ok(checked.keptInternalLinks.includes('/artikel/panduan-zat-besi-bayi'));
  assert.ok(checked.keptInternalLinks.includes('/product/abon-ayam'));
  assert.ok(!checked.keptInternalLinks.includes('/product/kremesan-ikan-kembung'));
  assert.ok(!checked.keptInternalLinks.includes('/artikel/naskah-draft-hold'));
  assert.ok(!checked.keptInternalLinks.includes('/product/produk-palsu'));
  assert.ok(!checked.keptInternalLinks.includes('/artikel/artikel-usia-6-bulan'));
  assert.ok(checked.keptCommercialLinks.length <= 2);
  assert.ok(checked.keptInternalLinks.length <= 5);
  assert.ok(checked.sanitizedHtml.includes('artikel draft tersembunyi'));
  assert.ok(checked.sanitizedHtml.includes('produk palsu'));
  assert.ok(checked.sanitizedHtml.includes('Kremesan 8M+'));
});

test('13. Cover policy rejects expiring Notion S3 file URLs and broken images, while preserving valid external HTTPS images', async () => {
  const expiring =
    'https://prod-files-secure.s3.us-west-2.amazonaws.com/abc/cover.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=12345';
  assert.equal(isExpiringNotionFileUrl(expiring), true);

  const expiredRes = await validateCoverImageSafely({
    rawUrl: expiring,
    isExpiringNotionUrl: true,
    suggestedCoverKey: 'nutrisi_besi',
    title: 'Artikel Tes Cover',
    category: 'Nutrisi Bayi',
    slug: 'artikel-tes-cover',
  });
  assert.equal(expiredRes.fallbackUsed, true);
  assert.equal(expiredRes.preservedOriginal, false);
  assert.ok(expiredRes.url.startsWith('https://images.'));
  assert.ok(expiredRes.altText.length >= 15);

  const brokenRes = await validateCoverImageSafely({
    rawUrl: 'https://images.unsplash.com/photo-broken-not-found',
    title: 'Artikel Cover Rusak',
    category: 'Tips Bunda',
    slug: 'artikel-cover-rusak',
    _testHooks: {
      coverCheckFn: async () => ({ ok: false, contentType: 'text/html', reason: 'HTTP 404' }),
    },
  });
  assert.equal(brokenRes.fallbackUsed, true);

  const validRes = await validateCoverImageSafely({
    rawUrl: 'https://cdn.example.com/mpasi-homemade.jpg',
    title: 'Artikel Cover Valid',
    category: 'Tips Bunda',
    slug: 'artikel-cover-valid',
    _testHooks: {
      coverCheckFn: async () => ({ ok: true, contentType: 'image/jpeg' }),
    },
  });
  assert.equal(validRes.preservedOriginal, true);
  assert.equal(validRes.url, 'https://cdn.example.com/mpasi-homemade.jpg');
});

test('14. SSRF-safe external reference verifier blocks private IPs, untrusted domains, bad redirects, and mismatched topics', async () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('10.12.0.5'), true);
  assert.equal(isPrivateOrReservedIp('192.168.0.1'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

  assert.equal(validateReferenceUrlSafety('http://www.idai.or.id/test').safe, false);
  assert.equal(validateReferenceUrlSafety('https://localhost/test').safe, false);
  assert.equal(validateReferenceUrlSafety('https://169.254.169.254/latest/meta-data').safe, false);
  assert.equal(validateReferenceUrlSafety('https://untrusted-blog.example/mpasi').safe, false);
  assert.equal(validateReferenceUrlSafety('https://www.idai.or.id/artikel/mpasi').safe, true);

  const summary = await verifyExternalReferencesSafely({
    manuscriptText: 'Kebutuhan zat besi heme dan protein hewani pada MPASI bayi mencegah anemia.',
    references: [
      {
        title: 'Panduan Zat Besi Bayi IDAI',
        organization: 'IDAI',
        url: 'https://www.idai.or.id/artikel/zat-besi-bayi',
      },
      {
        title: 'Halaman Redirect Berbahaya',
        organization: 'WHO',
        url: 'https://www.who.int/redirect-ssrf',
      },
    ],
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      fetchFn: async (url) => {
        if (url.includes('redirect-ssrf')) {
          return new Response('', {
            status: 302,
            headers: { location: 'http://127.0.0.1:8080/internal' },
          });
        }
        return new Response(
          '<html><head><title>Zat Besi Bayi & Pencegahan Anemia</title></head><body><p>Artikel mengenai asupan zat besi untuk mencegah anemia pada bayi MPASI.</p></body></html>',
          { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
        );
      },
    },
  });

  assert.equal(summary.verifiedCount, 1);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.results[0].verified, true);
  assert.equal(summary.results[1].verified, false);
});

test('15 & 16 & 17. Feature flag defaults disabled, editorial dry-run mutates zero records, migration/audit scripts & secret redaction work cleanly', async () => {
  const prevFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  delete process.env.HYBRID_EDITORIAL_ENABLED;
  assert.equal(isHybridEditorialEnabled(), false);
  process.env.HYBRID_EDITORIAL_ENABLED = 'false';
  assert.equal(isHybridEditorialEnabled(), false);
  if (prevFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevFlag;
  else delete process.env.HYBRID_EDITORIAL_ENABLED;

  // Dry-run editorial workflow performs ZERO mutations
  let mutationCount = 0;
  const page = makeNotionPage({
    id: 'ms-dryrun-1',
    title: 'Uji Simulasi Editorial Tanpa Mutasi Notion',
    slug: 'uji-simulasi-editorial-tanpa-mutasi',
    editorialStatus: 'Ready for AI Edit',
    author: 'Tim Gizi',
  });
  const snapshots = new Map();

  const dryRes = await runEditorialWorkflowAction({
    mode: 'editorial-dry-run',
    pageId: 'ms-dryrun-1',
    _testHooks: {
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({ text: makeMockEditedJson() }),
      },
      editorialHooks: { skipLiveNetworkChecks: true },
      manuscriptHooks: {
        fetchNotionPagesFn: async () => [page],
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
        updateNotionPageFn: async () => {
          mutationCount++;
          return { ok: true, status: 200 };
        },
        appendNotionBlocksFn: async () => {
          mutationCount++;
          return { ok: true, status: 200 };
        },
        deleteNotionBlockFn: async () => {
          mutationCount++;
          return { ok: true, status: 200 };
        },
        snapshotStore: snapshots,
      },
    },
  });

  assert.equal(dryRes.ok, true);
  assert.equal(mutationCount, 0, 'editorial-dry-run MUST NOT mutate Notion');
  assert.equal(snapshots.size, 0, 'editorial-dry-run MUST NOT write snapshots');

  // Legacy audit & additive schema migration plan
  const audit = analyzeLegacyNotionPages([
    makeNotionPage({ id: 'a1', title: 'Row Kosong Status' }),
    makeNotionPage({
      id: 'a2',
      title: 'Row Expiring Cover',
      status: 'Published',
      coverUrl: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/x/y.png?X-Amz-Signature=abc',
    }),
  ]);
  assert.equal(audit.summary.emptyStatusCount, 1);
  assert.equal(audit.summary.missingEditorialStatusCount, 2);
  assert.equal(audit.summary.expiringCoverUrlCount, 1);

  const plan = buildSchemaMigrationPlan({
    Title: { type: 'title' },
    Status: { type: 'select' },
  });
  assert.ok(plan.propertiesToAdd['Editorial Status']);
  assert.ok(plan.propertiesToAdd['Original Content']);
  assert.ok(plan.propertiesToAdd['Medical Risk Level']);
  assert.equal(plan.propertiesToAdd['Status'], undefined, 'Existing Status property must NOT be overwritten');

  // Secret redaction hygiene
  const leaked = 'Error Bearer sk-test-secret-12345 key=AIzaSyDummySecretValue1234567890 ntn_DummySecretToken123456';
  const cleaned = redactSecrets(leaked);
  assert.equal(cleaned.includes('AIzaSyDummySecretValue1234567890'), false);
  assert.equal(cleaned.includes('ntn_DummySecretToken123456'), false);
  assert.equal(cleaned.includes('sk-test-secret-12345'), false);
});

test('18. Zero-touch policy removes 3-manuscript threshold: auto-publishes immediately when HYBRID_AUTO_PUBLISH_ENABLED=true even with 0 prior human publications', async () => {
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  assert.equal(isHybridAutoPublishEnabled(), false);
  assert.equal(MIN_APPROVED_HUMAN_PUBLICATIONS_FOR_AUTO_PUBLISH, 0);

  const emptyHumanCatalog: ExistingArticleSummary[] = [];
  assert.equal(countPublishedHumanArticles(emptyHumanCatalog), 0);

  const msPage = makeNotionPage({
    id: 'ms-zero-touch-1',
    title: 'Panduan MPASI Protein Hewani Harian untuk Bayi Sehat',
    slug: 'panduan-mpasi-protein-hewani-sehat',
    status: 'Draft',
    editorialStatus: 'Ready for AI Edit',
    contentSource: 'Human Written',
    author: 'Bidan Sari',
  });
  const ms = parseNotionPageToManuscript(msPage, makeHealthyBlocks(true));

  // When HYBRID_AUTO_PUBLISH_ENABLED=false, Low Risk + QC Passed holds at Pending Editorial Review
  const manualGateRes = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: emptyHumanCatalog,
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({ text: makeMockEditedJson() }),
      },
    },
  });
  assert.equal(manualGateRes.qcOutput.qc.passed, true);
  assert.equal(manualGateRes.targetEditorialStatus, 'Pending Editorial Review');
  assert.equal(manualGateRes.legacyStatus, 'Draft');

  // Once HYBRID_AUTO_PUBLISH_ENABLED=true, ZERO prior human articles are required -> immediate Published!
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';
  const zeroTouchRes = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: emptyHumanCatalog,
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({ text: makeMockEditedJson() }),
      },
    },
  });

  if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
  else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;

  assert.equal(zeroTouchRes.targetEditorialStatus, 'Published');
  assert.equal(zeroTouchRes.legacyStatus, 'Published');
  assert.equal(zeroTouchRes.article.author, 'Bidan Sari');
});

test('19. Disabled HYBRID_EDITORIAL_ENABLED=false blocks process-human-queue strictly, and expiring Notion file URLs are stripped from inline blocks', async () => {
  const prevFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'false';
  let mutated = 0;

  const queueBlocked = await runEditorialWorkflowAction({
    mode: 'process-human-queue',
    _testHooks: {
      manuscriptHooks: {
        fetchNotionPagesFn: async () => {
          mutated++;
          return [];
        },
      },
    },
  });
  if (prevFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevFlag;
  else delete process.env.HYBRID_EDITORIAL_ENABLED;

  assert.equal(queueBlocked.status, 'skipped_disabled');
  assert.equal(mutated, 0);

  // Expiring AWS S3 signed image blocks MUST NOT appear in rendered article HTML
  const renderedHtml = convertNotionBlocksToHtml([
    {
      type: 'paragraph',
      paragraph: { rich_text: [{ plain_text: 'Paragraf aman untuk pembaca.' }] },
    },
    {
      type: 'image',
      image: {
        type: 'file',
        file: {
          url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/bucket/temp.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef',
        },
        caption: [{ plain_text: 'Gambar sementara' }],
      },
    },
    {
      type: 'image',
      image: {
        type: 'external',
        external: { url: 'https://images.unsplash.com/photo-12345' },
        caption: [{ plain_text: 'Gambar permanen' }],
      },
    },
  ]);

  assert.equal(renderedHtml.includes('prod-files-secure.s3'), false);
  assert.equal(renderedHtml.includes('X-Amz-Signature'), false);
  assert.ok(renderedHtml.includes('https://images.unsplash.com/photo-12345'));
});

test('20. Lossless >4,500-char inline Notion archive restores without KV, preserves archive blocks during Stage 2, aborts Published on Stage 2 failure, and detects concurrent edits', async () => {
  const longText = 'Naskah panjang SobatBunda tanpa karakter terpotong sama sekali. '.repeat(90);
  assert.ok(longText.length > 4500);

  const page = makeNotionPage({
    id: 'ms-notion-durable-1',
    title: 'Naskah Panjang Tahan Gangguan KV',
    slug: 'naskah-panjang-tahan-gangguan-kv',
    editorialStatus: 'Ready for AI Edit',
    author: 'Bidan Sari',
    lastEditedTime: '2026-12-06T00:00:00.000Z',
  });
  const origBlocks = [
    { id: 'orig-blk-1', type: 'paragraph', paragraph: { rich_text: [{ plain_text: longText }] } },
  ];
  const ms = parseNotionPageToManuscript(page, origBlocks);

  const snapRes = await preserveOriginalManuscript(ms, { dryRun: true });
  const archiveBlocks = buildPrivateNotionArchiveBlocks(snapRes.snapshot);
  // Simulate empty KV / empty snapshotStore — restore strictly from Notion inline archive blocks!
  const restoredFromNotionBlocks = await restoreOriginalManuscript(ms.pageId, {
    _testHooks: {
      fetchNotionPageFn: async () => ({ id: ms.pageId, properties: {} }),
      fetchNotionBlocksFn: async () => archiveBlocks,
    },
  });
  assert.equal(restoredFromNotionBlocks.restored, true);
  assert.equal(restoredFromNotionBlocks.snapshot?.originalContentPlain, longText.trim());
  assert.equal(restoredFromNotionBlocks.snapshot?.originalChecksum, snapRes.snapshot.originalChecksum);

  // Stage 2 MUST NOT delete existing [Arsip Naskah Asli ...] blocks, and Stage 2 delete failure MUST abort property update!
  const deletedIds: string[] = [];
  let pageUpdatedOnPartialFailure = false;
  const partialFailRes = await updateNotionManuscriptPage({
    manuscript: ms,
    editorialStatus: 'Published',
    legacyStatus: 'Published',
    preserveSnapshot: snapRes.snapshot,
    replacementBlocks: [
      { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: 'Konten baru.' } }] } },
    ],
    _testHooks: {
      fetchSchemaFn: async () => ({}),
      fetchNotionBlocksFn: async () => [
        origBlocks[0],
        {
          id: 'archive-blk-keep',
          type: 'callout',
          callout: {
            rich_text: [{ plain_text: `[Arsip Naskah Asli — JANGAN UBAH] Checksum: ${snapRes.snapshot.originalChecksum}` }],
          },
        },
      ],
      appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
      deleteNotionBlockFn: async (id) => {
        deletedIds.push(id);
        return { ok: false, status: 500, error: 'Simulated delete error' };
      },
      updateNotionPageFn: async () => {
        pageUpdatedOnPartialFailure = true;
        return { ok: true, status: 200 };
      },
    },
  });
  assert.equal(partialFailRes.ok, false);
  assert.equal(partialFailRes.partialDeleteFailure, true);
  assert.deepEqual(deletedIds, ['orig-blk-1'], 'Private [Arsip Naskah Asli] block MUST NEVER be deleted');
  assert.equal(pageUpdatedOnPartialFailure, false, 'Page MUST NOT be marked Published when Stage 2 delete fails');

  // Optimistic concurrency guard aborts if human modified page concurrently
  const conflictRes = await updateNotionManuscriptPage({
    manuscript: ms,
    editorialStatus: 'Pending Editorial Review',
    expectedLastEditedTime: '2026-12-06T00:00:00.000Z',
    _testHooks: {
      fetchNotionPageFn: async () => ({
        ...page,
        last_edited_time: '2026-12-06T00:05:00.000Z',
      }),
      updateNotionPageFn: async () => ({ ok: true, status: 200 }),
    },
  });
  assert.equal(conflictRes.ok, false);
  assert.equal(conflictRes.conflictDetected, true);
});

test('21. Reference verification rejects 1-word generic overlap, rejects soft-404 thin pages, and escalates unreachable health refs', async () => {
  const mismatchAndThin = await verifyExternalReferencesSafely({
    manuscriptText: 'Panduan pencegahan anemia melalui zat besi heme hati ayam untuk MPASI bayi.',
    references: [
      {
        title: 'Artikel Pajak Umum Indonesia',
        organization: 'Kemenkes RI',
        url: 'https://keslan.kemkes.go.id/artikel/umum-sekali',
      },
      {
        title: 'Halaman Error Kosong',
        organization: 'WHO',
        url: 'https://www.who.int/soft-404',
      },
    ],
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      fetchFn: async (url) => {
        if (url.includes('soft-404')) {
          return new Response('<html><title>404 Not Found</title><body>Not found</body></html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          });
        }
        return new Response(
          '<html><head><title>Informasi Administrasi Fasilitas Layanan Indonesia</title></head><body><p>Pengumuman jadwal administrasi kantor pusat kesehatan di Indonesia bulan depan untuk pegawai.</p></body></html>',
          { status: 200, headers: { 'content-type': 'text/html' } }
        );
      },
    },
  });

  assert.equal(mismatchAndThin.verifiedCount, 0);
  assert.equal(mismatchAndThin.results[0].topicAligned, false);
  assert.equal(mismatchAndThin.results[1].verified, false);

  // Health article whose external references all failed verification MUST NOT auto-publish
  const paras = makeLongParagraphs(620);
  const articleHtml = `<h2>Pentingnya Zat Besi untuk Bayi</h2><p>${paras[0]}</p><h2>Cara Menyajikan Lauk Sehat</h2><p>${paras[1]} Pelajari <a href="/product/abon-ayam">Abon Ayam</a> dan <a href="https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi">IDAI</a>.</p><p>${paras[2]}</p><p>${paras[3]}</p>`;
  const qc = evaluateHybridEditorialSafetyAndQC({
    article: {
      id: 'ref-fail-check',
      title: 'Panduan Lengkap Asupan Zat Besi Harian Bayi Usia 6 Bulan',
      slug: 'panduan-lengkap-asupan-zat-besi-bayi',
      excerpt:
        'Panduan praktis asupan zat besi harian bayi agar Bunda mudah menyajikan menu MPASI bergizi seimbang di meja makan keluarga.',
      coverImage: 'https://images.unsplash.com/photo-1766375888258-da3f1638009c',
      coverImageAlt: 'Mangkuk bubur MPASI bernutrisi tinggi zat besi untuk si kecil',
      category: 'Nutrisi Bayi',
      author: 'Bidan Sari',
      publishedDate: '2026-12-06',
      updatedDate: '2026-12-06',
      status: 'Draft',
      featured: true,
      seoTitle: 'Panduan Asupan Zat Besi Harian Bayi — SobatBunda',
      seoDescription:
        'Pelajari panduan asupan zat besi harian bayi yang aman serta cara menyajikan menu MPASI bergizi seimbang untuk dukung tumbuh kembang optimal.',
      focusKeyword: 'zat besi harian bayi',
      tags: ['Nutrisi Bayi'],
      contentHtml: articleHtml,
      relatedProductSlugs: ['abon-ayam'],
      source: 'notion',
    },
    references: [
      {
        title: 'MPASI IDAI',
        organization: 'IDAI',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
    existingCatalog: [],
    referenceVerification: {
      checkedCount: 1,
      verifiedCount: 0,
      failedCount: 1,
      warningCount: 0,
      results: [],
      failures: ['https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi: HTTP 404'],
      warnings: [],
    },
    allowAutoPublish: true,
  });

  assert.equal(qc.autoPublishEligible, false);
  assert.ok(
    qc.targetEditorialStatus === 'Medical Hold' ||
      qc.targetEditorialStatus === 'Pending Editorial Review',
    `Expected Medical Hold or Pending Editorial Review, got ${qc.targetEditorialStatus}`
  );
});

test('22. Tightened pediatric safety gate catches infant herbal remedies, unwarned choking foods, and developmental/allergy escalations', () => {
  const refs = [
    {
      title: 'MPASI IDAI',
      organization: 'IDAI',
      url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
    },
  ];

  const herbalInfant = assessPediatricMedicalRisk({
    title: 'Ramuan Tradisional untuk Bayi 4 Bulan Saat Batuk',
    contentHtml: '<p>Bunda bisa memberikan ramuan herbal kencur untuk bayi 4 bulan sebanyak dua sendok setiap pagi.</p>',
    category: 'Tips Bunda',
    references: refs,
  });
  assert.equal(herbalInfant.requiresMedicalHold, true);
  assert.equal(herbalInfant.level, 'High');

  const chokingUnwarned = assessPediatricMedicalRisk({
    title: 'Ide Bekal Camilan Anak Batita Praktis di Rumah',
    contentHtml: '<p>Siapkan potongan bakso sapi dan sosis gurih untuk camilan sore si kecil di rumah.</p>',
    category: 'Resep MPASI',
    references: refs,
  });
  assert.equal(chokingUnwarned.requiresEditorialReview, true);
  assert.notEqual(chokingUnwarned.level, 'Low');

  const devDelay = assessPediatricMedicalRisk({
    title: 'Mengenal Tanda Speech Delay pada Anak Usia Dua Tahun',
    contentHtml: '<p>Kenali ciri speech delay dan terapi wicara dini bagi buah hati Anda.</p>',
    category: 'Parenting',
    references: refs,
  });
  assert.equal(devDelay.requiresEditorialReview, true);
});

test('23. Legacy empty-Status audit classifies legacy rows vs unpublished drafts and backfill guard refuses private Editorial Status', () => {
  const audit = analyzeLegacyNotionPages([
    makeNotionPage({
      id: 'legacy-match-1',
      title: 'Jadwal Makan MPASI Bayi 6-12 Bulan Sesuai Feeding Rules IDAI',
      slug: 'jadwal-makan-mpasi-bayi-6-12-bulan-sesuai-feeding-rules',
      status: '',
    }),
    makeNotionPage({
      id: 'private-empty-status-1',
      title: 'Naskah Baru Belum Selesai',
      slug: 'naskah-baru-belum-selesai',
      status: '',
      editorialStatus: 'Draft - Manual Input',
      contentSource: 'Human Written',
    }),
  ]);

  assert.equal(audit.summary.emptyStatusCount, 2);
  assert.equal(audit.summary.emptyStatusLikelyLegacyCount, 1);
  assert.equal(audit.summary.emptyStatusLikelyDraftCount, 1);
  assert.equal(audit.emptyStatusRows[0].classification, 'likely_legacy_article');
  assert.equal(audit.emptyStatusRows[1].classification, 'likely_unpublished_draft');

  // Even if someone accidentally passes a private-status pageId into the allowlist, backfill MUST refuse it
  const refused = evaluateBackfillCandidate({
    page: makeNotionPage({
      id: 'private-empty-status-1',
      title: 'Naskah Baru Belum Selesai',
      editorialStatus: 'Pending Editorial Review',
    }),
    schemaProps: { Status: { type: 'select' } },
    allowlistedPageIds: new Set(['private-empty-status-1']),
  });
  assert.equal(refused.eligible, false);
  assert.ok(refused.reason?.includes('Ditolak'));

  const allowed = evaluateBackfillCandidate({
    page: makeNotionPage({
      id: 'legacy-match-1',
      title: 'Artikel Lama Valid',
      slug: 'artikel-lama-valid',
      status: '',
    }),
    schemaProps: { Status: { type: 'select' } },
    allowlistedPageIds: new Set(['legacy-match-1']),
  });
  assert.equal(allowed.eligible, true);
  assert.equal(allowed.updateProps?.['Status']?.select?.name, 'Published');
  assert.equal(allowed.updateProps?.['Editorial Status']?.select?.name, 'Published');
  assert.equal(allowed.updateProps?.['Content Source']?.select?.name, 'AI Generated');
});

test('24. Bounded self-correction loop autonomously fixes short word count, missing internal links, incomplete SEO metadata, Mama tone, promo hype, and inaccurate catalog terminology', async () => {
  const msPage = makeNotionPage({
    id: 'ms-self-correct-1',
    title: 'Tips Menyajikan Lauk Tabur MPASI 6 Bulan di Rumah',
    slug: 'tips-menyajikan-lauk-tabur-mpasi-6-bulan',
    editorialStatus: 'Ready for AI Edit',
    author: 'Bidan Sari',
    focusKeyword: '',
  });
  // Clear SEO fields to force autonomous detection & correction
  msPage.properties['Focus Keyword'] = { rich_text: [] };
  msPage.properties['SEO Title'] = { rich_text: [] };
  msPage.properties['SEO Description'] = { rich_text: [] };

  const ms = parseNotionPageToManuscript(msPage, makeHealthyBlocks(true));
  const promptsSeen: string[] = [];

  const res = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }) => {
          promptsSeen.push(contents);
          if (promptsSeen.length === 1) {
            // Pass 0 simulates flawed draft: <500 words, no internal link, incomplete SEO, "Mama", promo hype, inaccurate product name
            return {
              text: makeMockEditedJson({
                focusKeyword: '',
                seoTitle: 'Singkat',
                seoDescription: 'Pendek sekali.',
                sections: [
                  {
                    headingH2: 'Tips Untuk Mama di Rumah',
                    paragraphs: [
                      'Halo Mama, buruan checkout produk kami Abon Sapi SobatBunda terbaik nomor 1 untuk bayi 6 bulan. Berikan makanan bergizi setiap pagi.',
                      'Variasi lauk membantu selera makan si kecil tetap terjaga.',
                    ],
                  },
                ],
              }),
            };
          }
          // Correction Pass 1 fixes ALL diagnostic failures cleanly
          return {
            text: makeMockEditedJson({
              title: 'Tips Menyajikan Lauk Tabur MPASI 6 Bulan Bergizi untuk Bayi',
              slug: 'tips-menyajikan-lauk-tabur-mpasi-6-bulan',
              focusKeyword: 'lauk tabur mpasi 6 bulan',
              seoTitle: 'Tips Lauk Tabur MPASI 6 Bulan Bergizi — SobatBunda',
              seoDescription:
                'Panduan menyajikan lauk tabur mpasi 6 bulan yang lembut, tanpa MSG, dan kaya protein hewani untuk mendukung gizi harian si kecil bersama Bunda.',
              sections: [
                {
                  headingH2: 'Memilih Tekstur Lauk Tabur MPASI Usia 6 Bulan',
                  paragraphs: makeLongParagraphs(340),
                },
                {
                  headingH2: 'Padu Padan Praktis Abon Bayi 6M+ Tanpa MSG',
                  paragraphs: [
                    `${makeLongParagraphs(280)[0]} Untuk awal MPASI usia 6 bulan+, Bunda dapat memilih <a href="/product/abon-ayam">Abon Bayi — Ayam Kampung</a> atau <a href="/shop/abon">koleksi Abon Bayi 6M+ SobatBunda</a> yang berserat halus.`,
                    makeLongParagraphs(120)[0],
                  ],
                },
              ],
            }),
          };
        },
      },
    },
  });

  assert.equal(promptsSeen.length, 2, 'Should run initial enhancement + 1 targeted self-correction pass');
  assert.ok(promptsSeen[1].includes('PERBAIKAN OTONOM'));
  assert.ok(promptsSeen[1].includes('Mama'));
  assert.equal(res.selfCorrectionAttempts, 1);
  assert.ok((res.repairedIssues?.length || 0) >= 3);
  assert.equal(res.targetEditorialStatus, 'Published');
  assert.equal(res.legacyStatus, 'Published');
  assert.equal(res.article.author, 'Bidan Sari');
});

test('25. Automated keyword cannibalization resolution pivots overlapping angle & links to existing article, while blocking stubborn duplicates', async () => {
  const existingCatalog: ExistingArticleSummary[] = [
    {
      id: 'existing-protein-1',
      title: 'Panduan MPASI Protein Hewani untuk Bayi 6 Bulan Pertama',
      slug: 'panduan-mpasi-protein-hewani-bayi-6-bulan',
      status: 'Published',
      editorialStatus: 'Published',
      contentSource: 'AI Generated',
      publishedDate: '2026-12-01',
      focusKeyword: 'mpasi protein hewani bayi 6 bulan',
      tags: ['Nutrisi Bayi', 'Protein Hewani'],
      plainExcerpt: 'Panduan dasar protein hewani untuk bayi.',
      source: 'notion',
    },
  ];

  const overlapPage = makeNotionPage({
    id: 'ms-overlap-1',
    title: 'Panduan MPASI Protein Hewani untuk Bayi 6 Bulan Pertama',
    slug: 'panduan-mpasi-protein-hewani-bayi-6-bulan',
    editorialStatus: 'Ready for AI Edit',
    author: 'Ahli Gizi Dina',
    focusKeyword: 'mpasi protein hewani bayi 6 bulan',
  });
  const ms = parseNotionPageToManuscript(overlapPage, makeHealthyBlocks(true));
  const promptsSeen: string[] = [];

  // 25a. Proactive cannibalization guidance pivots Pass 0 to distinct intent + links existing article
  const resolved = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog,
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }) => {
          promptsSeen.push(contents);
          const paras = makeLongParagraphs(620);
          return {
            text: makeMockEditedJson({
              title: 'Kesalahan Umum Pemberian Sumber Protein Hewani Awal MPASI dan Solusinya',
              slug: 'kesalahan-umum-protein-hewani-mpasi-dan-solusi',
              focusKeyword: 'kesalahan pemberian protein hewani mpasi',
              seoTitle: 'Kesalahan Umum Protein Hewani MPASI & Solusi — SobatBunda',
              seoDescription:
                'Pelajari kesalahan pemberian protein hewani mpasi yang sering terjadi serta cara praktis mengatasinya bersama panduan aman SobatBunda.',
              sections: [
                {
                  headingH2: 'Kekeliruan Tekstur dan Takaran Protein Hewani Harian',
                  paragraphs: [
                    `${paras[0]} Bila Bunda ingin mempelajari dasar jadwal awalnya, simak juga <a href="/artikel/panduan-mpasi-protein-hewani-bayi-6-bulan">Panduan MPASI Protein Hewani untuk Bayi 6 Bulan Pertama</a>.`,
                    ...paras.slice(1, 4),
                  ],
                },
                {
                  headingH2: 'Langkah Koreksi Praktis di Meja Makan Keluarga',
                  paragraphs: [
                    `${paras[4] || paras[0]} Bunda dapat memadukan menu dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> yang lembut sesuai usia.`,
                  ],
                },
              ],
            }),
          };
        },
      },
    },
  });

  assert.ok(promptsSeen[0].includes('PERINGATAN KEYWORD CANNIBALIZATION'));
  assert.ok(promptsSeen[0].includes('/artikel/panduan-mpasi-protein-hewani-bayi-6-bulan'));
  assert.equal(resolved.targetEditorialStatus, 'Published');
  assert.equal(resolved.linkValidation.keptInternalLinks.includes('/artikel/panduan-mpasi-protein-hewani-bayi-6-bulan'), true);

  // 25b. Stubborn near-duplicate across retries MUST stay blocked (Draft)
  let duplicateCalls = 0;
  const blockedDuplicate = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog,
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => {
          duplicateCalls++;
          return {
            text: makeMockEditedJson({
              title: 'Panduan MPASI Protein Hewani untuk Bayi 6 Bulan Pertama',
              slug: 'panduan-mpasi-protein-hewani-bayi-6-bulan',
              focusKeyword: 'mpasi protein hewani bayi 6 bulan',
            }),
          };
        },
      },
    },
  });

  assert.equal(duplicateCalls, 3, 'Should attempt initial + up to 2 bounded correction tries before blocking');
  assert.equal(blockedDuplicate.targetEditorialStatus, 'QC Failed / Revision Needed');
  assert.equal(blockedDuplicate.legacyStatus, 'Draft');
});

test('26. Broken external reference is autonomously replaced with verified WHO/IDAI source when reachable, while unverified clinical claims still hold in Medical Hold', async () => {
  const msPage = makeNotionPage({
    id: 'ms-ref-recover-1',
    title: 'Pentingnya Zat Besi Harian dalam Menu MPASI Pertama',
    slug: 'pentingnya-zat-besi-harian-menu-mpasi',
    editorialStatus: 'Ready for AI Edit',
    author: 'Bidan Sari',
    focusKeyword: 'zat besi mpasi bayi',
  });
  const ms = parseNotionPageToManuscript(msPage, makeHealthyBlocks(false));

  // 26a. Pass 0 cites 404 reference -> replaced cleanly by curated reachable WHO/IDAI ref & publishes
  let refCalls = 0;
  const recovered = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: false,
    allowAutoPublish: true,
    _testHooks: {
      referenceVerifier: {
        dnsLookupFn: async () => ['104.18.12.34'],
        fetchFn: async (url) => {
          if (url.includes('broken-old-link')) {
            return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/html' } });
          }
          return new Response(
            '<html><head><title>Complementary Feeding & Iron Nutrition for Infants</title></head><body><p>WHO guidance on complementary feeding, protein hewani, and iron intake for infants 6-23 months to prevent anaemia.</p></body></html>',
            { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
          );
        },
      },
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => {
          refCalls++;
          return {
            text: makeMockEditedJson({
              title: 'Pentingnya Zat Besi Harian dalam Menu MPASI Pertama Si Kecil',
              slug: 'pentingnya-zat-besi-harian-menu-mpasi',
              focusKeyword: 'zat besi mpasi bayi',
              references:
                refCalls === 1
                  ? [
                      {
                        title: 'Tautan Lama Putus',
                        organization: 'IDAI',
                        url: 'https://www.idai.or.id/artikel/broken-old-link',
                      },
                    ]
                  : [
                      {
                        title: 'Infant and Young Child Feeding',
                        organization: 'World Health Organization (WHO)',
                        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
                      },
                    ],
            }),
          };
        },
      },
    },
  });

  assert.equal(refCalls, 2);
  assert.equal(recovered.referenceVerification.verifiedCount, 1);
  assert.equal(recovered.targetEditorialStatus, 'Published');
  assert.equal(recovered.legacyStatus, 'Published');

  // 26b. Clinical statistic claim where ALL verification HTTP calls fail 404 MUST remain held (Draft / Medical Hold)
  const unverifiedHold = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: false,
    allowAutoPublish: true,
    _testHooks: {
      referenceVerifier: {
        dnsLookupFn: async () => ['104.18.12.34'],
        fetchFn: async () =>
          new Response('Server Error', { status: 503, headers: { 'content-type': 'text/html' } }),
      },
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({
          text: makeMockEditedJson({
            title: 'Uji Klinis Zat Besi Menurunkan 90% Anemia Bayi',
            slug: 'uji-klinis-zat-besi-anemia-bayi',
            focusKeyword: 'zat besi anemia bayi',
            sections: [
              {
                headingH2: 'Temuan Penelitian Zat Besi pada Bayi',
                paragraphs: [
                  `Menurut penelitian terbaru membuktikan asupan ini menurunkan 90% bayi mengalami anemia dalam satu bulan. ${makeLongParagraphs(320)[0]}`,
                  ...makeLongParagraphs(320),
                ],
              },
              {
                headingH2: 'Penerapan Harian Aman di Rumah',
                paragraphs: [
                  `Bunda bisa mengeksplorasi <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sebagai variasi lauk harian.`,
                ],
              },
            ],
          }),
        }),
      },
    },
  });

  assert.equal(unverifiedHold.referenceVerification.verifiedCount, 0);
  assert.equal(unverifiedHold.targetEditorialStatus, 'Medical Hold');
  assert.equal(unverifiedHold.legacyStatus, 'Draft');
});

test('27. Medical safety self-correction qualifies correctable choking hazards cleanly while unresolvable dosing/herbal claims stay Medical Hold', async () => {
  // 27a. Choking food without safe prep on Pass 0 -> Pass 1 adds explicit safe preparation -> Low risk -> Published
  const chokePage = makeNotionPage({
    id: 'ms-choke-fix-1',
    title: 'Menyajikan Finger Food Buah dan Kacang Halus untuk Anak',
    slug: 'finger-food-buah-aman-untuk-anak',
    editorialStatus: 'Ready for AI Edit',
    author: 'Bidan Sari',
    focusKeyword: 'finger food buah aman',
  });
  const msChoke = parseNotionPageToManuscript(chokePage, makeHealthyBlocks(true));
  let chokePass = 0;

  const correctedSafe = await processHumanManuscriptWithAI({
    manuscript: msChoke,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => {
          chokePass++;
          const paras = makeLongParagraphs(620);
          return {
            text: makeMockEditedJson({
              title: 'Panduan Menyajikan Finger Food Buah Aman Sesuai Tekstur Usia',
              slug: 'finger-food-buah-aman-untuk-anak',
              focusKeyword: 'finger food buah aman',
              sections: [
                {
                  headingH2:
                    chokePass === 1
                      ? 'Menu Camilan Siang Praktis Untuk Si Kecil'
                      : 'Persiapan Finger Food Buah Aman Tanpa Bahaya Tersedak',
                  paragraphs:
                    chokePass === 1
                      ? [
                          `Siapkan anggur utuh dan kacang utuh sebagai menu camilan siang agar anak senang mencoba finger food buah aman di meja makan. ${paras[0]}`,
                          ...paras.slice(1, 3),
                        ]
                      : [
                          `Untuk menyajikan finger food buah aman, hindari memberikan kacang utuh dan selalu belah empat memanjang buah anggur agar terhindar dari bahaya tersedak sesuai pedoman IDAI. ${paras[0]}`,
                          ...paras.slice(1, 3),
                        ],
                },
                {
                  headingH2: 'Kombinasi Protein Pendamping Harian',
                  paragraphs: [
                    `${paras[3] || paras[0]} Bunda dapat memadukan menu lunak dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a>.`,
                    ...paras.slice(4),
                  ],
                },
              ],
            }),
          };
        },
      },
    },
  });

  assert.equal(chokePass, 2);
  assert.equal(correctedSafe.medicalRiskLevel, 'Low');
  assert.equal(correctedSafe.targetEditorialStatus, 'Published');
  assert.equal(correctedSafe.legacyStatus, 'Published');

  // 27b. Persist dosing / herbal remedy claims MUST NOT bypass safety -> remains Medical Hold (Draft)
  const unsafePage = makeNotionPage({
    id: 'ms-unsafe-hold-1',
    title: 'Dosis Suplemen dan Ramuan Herbal Bayi 4 Bulan',
    slug: 'dosis-suplemen-ramuan-herbal-bayi',
    editorialStatus: 'Ready for AI Edit',
    author: 'Penulis Tamu',
    focusKeyword: 'dosis suplemen bayi',
  });
  const msUnsafe = parseNotionPageToManuscript(unsafePage, makeHealthyBlocks(true));

  const heldResult = await processHumanManuscriptWithAI({
    manuscript: msUnsafe,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-06',
    publishedDateWIB: '2026-12-06',
    dryRun: true,
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({
          text: makeMockEditedJson({
            title: 'Dosis Suplemen Harian dan Ramuan Herbal untuk Bayi',
            slug: 'dosis-suplemen-ramuan-herbal-bayi',
            focusKeyword: 'dosis suplemen bayi',
            sections: [
              {
                headingH2: 'Pemberian Dosis Suplemen Khusus Bayi',
                paragraphs: [
                  `Berikan dosis suplemen 5 mg/kg serta ramuan herbal untuk bayi setiap pagi tanpa perlu pemeriksaan dokter. ${makeLongParagraphs(580)[0]}`,
                  ...makeLongParagraphs(320),
                ],
              },
              {
                headingH2: 'Catatan Tambahan',
                paragraphs: [
                  `Baca informasi nutrisi di <a href="/shop/abon">katalog Abon Bayi SobatBunda</a>.`,
                ],
              },
            ],
            medicalRiskLevel: 'High',
            medicalRiskReasons: ['Mengandung anjuran dosis spesifik dan ramuan herbal pada bayi.'],
          }),
        }),
      },
    },
  });

  assert.equal(heldResult.medicalRiskLevel, 'High');
  assert.equal(heldResult.targetEditorialStatus, 'Medical Hold');
  assert.equal(heldResult.legacyStatus, 'Draft');
});

test('28. Zero-touch end-to-end daily cron publishes self-corrected human manuscript immediately when both flags are true, and falls back to Priority 3 AI if manuscript stays Medical Hold', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    // 28a. Self-corrected manuscript auto-publishes immediately with 0 prior human posts -> skips AI fallback
    const queuePage = makeNotionPage({
      id: 'ms-e2e-zero-1',
      title: 'Panduan MPASI Protein Hewani Harian Si Kecil',
      slug: 'panduan-mpasi-protein-hewani-harian-si-kecil',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      contentSource: 'Human Written',
      author: 'Bidan Sari',
    });

    let humanPass = 0;
    let fallbackCalled = false;
    const snapshots28a = new Map();
    const locks28a = new Map();
    const patchedStates: Array<string | undefined> = [];

    const pubRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH ASLI')) {
              fallbackCalled = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'fallback-not-expected') };
            }
            humanPass++;
            if (humanPass === 1) {
              // First attempt misses internal link -> auto-corrected in Attempt 1!
              return {
                text: makeMockEditedJson({
                  title: 'Panduan MPASI Protein Hewani Harian Si Kecil untuk Bunda',
                  slug: 'panduan-mpasi-protein-hewani-harian-si-kecil',
                  sections: [
                    {
                      headingH2: 'Peran Protein Hewani Awal MPASI',
                      paragraphs: makeLongParagraphs(340),
                    },
                    {
                      headingH2: 'Cara Penyajian Hangat di Rumah',
                      paragraphs: makeLongParagraphs(300),
                    },
                  ],
                }),
              };
            }
            return {
              text: makeMockEditedJson({
                title: 'Panduan MPASI Protein Hewani Harian Si Kecil untuk Bunda',
                slug: 'panduan-mpasi-protein-hewani-harian-si-kecil',
              }),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [queuePage],
          fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
          fetchSchemaFn: async () => ({}),
          updateNotionPageFn: async ({ properties }) => {
            patchedStates.push(properties?.['Editorial Status']?.select?.name);
            return { ok: true, status: 200 };
          },
          appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
          deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
          snapshotStore: snapshots28a,
          lockStore: locks28a,
        },
      },
    });

    assert.equal(pubRes.ok, true);
    assert.equal(pubRes.status, 'published');
    assert.equal(pubRes.editorialAction, 'process_ready_for_ai_edit');
    assert.equal(pubRes.contentSource, 'Human + AI Edited');
    assert.equal(pubRes.selfCorrectionAttempts, 1);
    assert.equal(pubRes.article?.author, 'Bidan Sari');
    assert.equal(fallbackCalled, false, 'AI fallback MUST be skipped when zero-touch human article publishes');
    assert.equal(patchedStates[patchedStates.length - 1], 'Published');

    // 28b. If manuscript stays Medical Hold after retries -> today slot falls through cleanly to Priority 3 AI!
    const unsafeQueuePage = makeNotionPage({
      id: 'ms-e2e-hold-1',
      title: 'Anjuran Madu Bayi 7 Bulan yang Tidak Aman',
      slug: 'anjuran-madu-bayi-7-bulan',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      contentSource: 'Human Written',
      author: 'Penulis Tamu',
    });
    const heldPatches: Array<string | undefined> = [];

    const fallbackRunRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-06T01:00:00.000Z'),
        deployHookFn: async () => false,
        persistFn: async (_article, targetStatus) => ({
          success: true,
          storageTarget: 'notion',
          notionPageId: `ai-fallback-ok-${targetStatus}`,
        }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (contents.includes('ISI NASKAH ASLI')) {
              return {
                text: makeMockEditedJson({
                  title: 'Memberikan Madu Murni untuk Bayi 7 Bulan Setiap Hari',
                  slug: 'anjuran-madu-bayi-7-bulan',
                  sections: [
                    {
                      headingH2: 'Pemberian Madu pada Bayi 7 Bulan',
                      paragraphs: [
                        `Bunda dapat memberikan satu sendok madu murni untuk bayi 7 bulan agar batuk mereda. ${makeLongParagraphs(600)[0]}`,
                        ...makeLongParagraphs(320),
                      ],
                    },
                    {
                      headingH2: 'Variasi Menu',
                      paragraphs: [`Coba <a href="/product/abon-ayam">Abon Ayam Kampung</a>.`],
                    },
                  ],
                  medicalRiskLevel: 'High',
                }),
              };
            }
            return {
              text: makeMockAiFallbackFromPrompt(contents, 'artikel-ai-cadangan-aman-mpasi'),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [unsafeQueuePage],
          fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
          fetchSchemaFn: async () => ({}),
          updateNotionPageFn: async ({ properties }) => {
            heldPatches.push(properties?.['Editorial Status']?.select?.name);
            return { ok: true, status: 200 };
          },
          appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
          deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(heldPatches[heldPatches.length - 1], 'Medical Hold');
    assert.equal(fallbackRunRes.ok, true);
    assert.equal(fallbackRunRes.status, 'published');
    assert.equal(fallbackRunRes.editorialAction, 'ai_fallback_generate');
    assert.equal(fallbackRunRes.contentSource, 'AI Generated');
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('29. Reproduces Dec 7 2026 incident: inline archive append advances last_edited_time without human edit and succeeds autonomously', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  const prevArchiveDb = process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';
  delete process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;

  try {
    const pages = new Map<string, any>([
      [
        'ms-dec7-1',
        makeNotionPage({
          id: 'ms-dec7-1',
          title: 'Panduan MPASI Protein Hewani Pertama Bayi',
          slug: 'panduan-mpasi-protein-hewani-pertama-bayi',
          status: 'Draft',
          editorialStatus: 'Ready for AI Edit',
          contentSource: 'Human Written',
          author: 'Bidan Sari',
          lastEditedTime: '2026-12-07T01:16:34.000Z',
        }),
      ],
      [
        'ms-dec7-2',
        makeNotionPage({
          id: 'ms-dec7-2',
          title: 'Jadwal Makan Anak 9 Bulan Anti GTM',
          slug: 'jadwal-makan-anak-9-bulan-anti-gtm',
          status: 'Draft',
          editorialStatus: 'Ready for AI Edit',
          contentSource: 'Human Written',
          author: 'Ahli Gizi Dina',
          lastEditedTime: '2026-12-07T01:10:00.000Z',
        }),
      ],
    ]);

    const blocksByPage = new Map<string, Array<Record<string, any>>>([
      ['ms-dec7-1', makeHealthyBlocks(true)],
      ['ms-dec7-2', makeHealthyBlocks(true)],
    ]);

    let tick = 35;
    let fallbackCalled = false;
    const snapshots = new Map();

    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T01:16:34.000Z'),
        deployHookFn: async () => false,
        persistFn: async (_article, targetStatus) => ({
          success: true,
          storageTarget: 'notion',
          notionPageId: `ai-fallback-${targetStatus}`,
        }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH ASLI')) {
              fallbackCalled = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'ai-fallback-not-expected') };
            }
            return {
              text: makeMockEditedJson({
                title: 'Panduan MPASI Protein Hewani Pertama Bayi Sesuai IDAI',
                slug: 'panduan-mpasi-protein-hewani-pertama-bayi',
              }),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pageId) => pages.get(pageId) || null,
          fetchNotionBlocksFn: async (pageId) => blocksByPage.get(pageId) || [],
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (pageId, children) => {
            const existing = blocksByPage.get(pageId) || [];
            const appended = children.map((c, idx) => {
              const t = c.type;
              const inner = t && c[t] ? { ...c[t] } : undefined;
              if (inner && Array.isArray(inner.rich_text)) {
                inner.rich_text = inner.rich_text.map((rt: any) => ({
                  ...rt,
                  plain_text: rt.plain_text ?? rt.text?.content ?? '',
                }));
              }
              return { ...c, ...(t && inner ? { [t]: inner } : {}), id: `blk-appended-${tick}-${idx}` };
            });
            blocksByPage.set(pageId, [...existing, ...appended]);
            const page = pages.get(pageId);
            if (page) {
              pages.set(pageId, {
                ...page,
                last_edited_time: `2026-12-07T01:16:${String(tick++).padStart(2, '0')}.000Z`,
              });
            }
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (blockId) => {
            for (const [pid, blks] of blocksByPage.entries()) {
              const filtered = blks.filter((b) => b.id !== blockId);
              if (filtered.length !== blks.length) {
                blocksByPage.set(pid, filtered);
                const page = pages.get(pid);
                if (page) {
                  pages.set(pid, {
                    ...page,
                    last_edited_time: `2026-12-07T01:16:${String(tick++).padStart(2, '0')}.000Z`,
                  });
                }
              }
            }
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ pageId, properties }) => {
            const page = pages.get(pageId);
            const nextEdTime = `2026-12-07T01:16:${String(tick++).padStart(2, '0')}.000Z`;
            if (page) {
              pages.set(pageId, {
                ...page,
                last_edited_time: nextEdTime,
                properties: {
                  ...page.properties,
                  ...properties,
                },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextEdTime };
          },
          snapshotStore: snapshots,
          lockStore: new Map(),
        },
      },
    });

    assert.equal(res.ok, true);
    assert.equal(res.status, 'published');
    assert.equal(res.editorialAction, 'process_ready_for_ai_edit');
    assert.equal(res.contentSource, 'Human + AI Edited');
    assert.equal(res.article?.author, 'Bidan Sari');
    assert.equal(fallbackCalled, false, 'AI fallback must NOT run when inline archival succeeds');
    const updatedPage = pages.get('ms-dec7-1');
    assert.equal(updatedPage.properties['Editorial Status']?.select?.name, 'Published');
    assert.ok(
      (blocksByPage.get('ms-dec7-1') || []).some((b) => isPrivateNotionBlock(b)),
      'Inline private archive block must be preserved on the page'
    );
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
    if (prevArchiveDb !== undefined) process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID = prevArchiveDb;
    else delete process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;
  }
});

function hydrateMockNotionChildren(children: Array<Record<string, any>>, prefix: string) {
  return children.map((c, idx) => {
    const t = c.type;
    const inner = t && c[t] ? { ...c[t] } : undefined;
    if (inner && Array.isArray(inner.rich_text)) {
      inner.rich_text = inner.rich_text.map((rt: any) => ({
        ...rt,
        plain_text: rt.plain_text ?? rt.text?.content ?? '',
        ...(rt.href || rt.text?.link?.url ? { href: rt.href ?? rt.text?.link?.url } : {}),
      }));
    }
    return { ...c, ...(t && inner ? { [t]: inner } : {}), id: `${prefix}-${idx}` };
  });
}

test('30. Durable Notion archive verification repairs missing inline archive on KV cache hit without false conflict, and skips redundant appends when archive already exists', async () => {
  const prevArchiveDb = process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;
  delete process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;

  try {
    const pageA = makeNotionPage({
      id: 'ms-cache-verified-a',
      title: 'Panduan MPASI Dengan Arsip Sudah Lengkap',
      slug: 'panduan-mpasi-arsip-lengkap',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Bidan Sari',
      lastEditedTime: '2026-12-07T02:00:00.000Z',
    });
    const baseBlocksA = makeHealthyBlocks(true);
    const msA = parseNotionPageToManuscript(pageA, baseBlocksA);

    // Build genuine matching inline archive blocks for A
    const preSnapA = await preserveOriginalManuscript(msA, { dryRun: true });
    const inlineArchiveBlocksA = hydrateMockNotionChildren(
      buildPrivateNotionArchiveBlocks(preSnapA.snapshot),
      'arch-a'
    );
    const blocksWithArchiveA = [...baseBlocksA, ...inlineArchiveBlocksA];
    const snapshotsA = new Map([[msA.pageId, preSnapA.snapshot]]);

    let appendCountA = 0;
    const resA = await preserveOriginalManuscript(msA, {
      _testHooks: {
        snapshotStore: snapshotsA,
        fetchNotionPageFn: async () => pageA,
        fetchNotionBlocksFn: async () => blocksWithArchiveA,
        appendNotionBlocksFn: async () => {
          appendCountA++;
          return { ok: true, status: 200 };
        },
        requireNotionDurableVerification: true,
      },
    });
    assert.equal(resA.preserved, true);
    assert.equal(resA.checksumVerified, true);
    assert.equal(resA.alreadyPreserved, true);
    assert.equal(resA.inlineArchiveAppended, false);
    assert.equal(appendCountA, 0, 'Already-archived Notion page MUST NOT trigger extra append');
    assert.equal(resA.verifiedLastEditedTime, '2026-12-07T02:00:00.000Z');

    // 30b: Cache has snapshot, Notion lacks inline archive blocks -> repairs Notion archive & refreshes timestamp
    let pageB = makeNotionPage({
      id: 'ms-cache-repair-b',
      title: 'Panduan MPASI Perlu Perbaikan Arsip Notion',
      slug: 'panduan-mpasi-repair-arsip',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Ahli Gizi Dina',
      lastEditedTime: '2026-12-07T03:00:00.000Z',
    });
    let blocksB = makeHealthyBlocks(true);
    const msB = parseNotionPageToManuscript(pageB, blocksB);
    const preSnapB = await preserveOriginalManuscript(msB, { dryRun: true });
    const snapshotsB = new Map([[msB.pageId, preSnapB.snapshot]]);

    let appendCountB = 0;
    const resB = await preserveOriginalManuscript(msB, {
      _testHooks: {
        snapshotStore: snapshotsB,
        fetchNotionPageFn: async () => pageB,
        fetchNotionBlocksFn: async () => blocksB,
        appendNotionBlocksFn: async (_pid, children) => {
          appendCountB++;
          blocksB = [...blocksB, ...hydrateMockNotionChildren(children, `repair-${appendCountB}`)];
          pageB = { ...pageB, last_edited_time: '2026-12-07T03:00:02.000Z' };
          return { ok: true, status: 200 };
        },
        requireNotionDurableVerification: true,
      },
    });

    assert.equal(appendCountB, 1, 'Missing Notion inline archive MUST be repaired even on cache hit');
    assert.equal(resB.preserved, true);
    assert.equal(resB.checksumVerified, true);
    assert.equal(resB.inlineArchiveAppended, true);
    assert.equal(resB.verifiedLastEditedTime, '2026-12-07T03:00:02.000Z');
    assert.equal(Boolean(resB.conflictDetected), false);

    // 30c: Fail closed when durable Notion archive fails while strict Notion verification is required
    const resFail = await preserveOriginalManuscript(msB, {
      _testHooks: {
        snapshotStore: new Map([[msB.pageId, preSnapB.snapshot]]),
        fetchNotionPageFn: async () => pageB,
        fetchNotionBlocksFn: async () => makeHealthyBlocks(true), // Still missing in Notion
        appendNotionBlocksFn: async () => ({ ok: false, status: 500, error: 'Notion append outage' }),
        requireNotionDurableVerification: true,
      },
    });
    assert.equal(resFail.preserved, false);
    assert.equal(resFail.checksumVerified, false);
  } finally {
    if (prevArchiveDb !== undefined) process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID = prevArchiveDb;
    else delete process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID;
  }
});

test('31. Genuine concurrent human content and title edits are detected before/during archive and after AI edit without overwriting human work', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    // 31a: Human edits title/content right during inline archive append -> conflict detected cleanly
    let pageDuringArchive = makeNotionPage({
      id: 'ms-human-race-1',
      title: 'Judul Awal Sebelum Revisi Manusia',
      slug: 'judul-awal-sebelum-revisi',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Bidan Sari',
      lastEditedTime: '2026-12-07T04:00:00.000Z',
    });
    let blocksDuringArchive = makeHealthyBlocks(true);
    let updateCallsA = 0;

    const raceRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T04:00:00.000Z'),
        deployHookFn: async () => false,
        persistFn: async () => ({ success: true, storageTarget: 'notion', notionPageId: 'ai-fb-31a' }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => ({
            text: makeMockAiFallbackFromPrompt(contents, 'fallback-31a-after-conflict'),
          }),
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [pageDuringArchive],
          fetchNotionPageFn: async () => pageDuringArchive,
          fetchNotionBlocksFn: async () => blocksDuringArchive,
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (_pid, children) => {
            blocksDuringArchive = [
              ...blocksDuringArchive,
              ...hydrateMockNotionChildren(children, 'race-arch'),
            ];
            // Simulate concurrent human edit to page Title & content right during archival!
            pageDuringArchive = {
              ...pageDuringArchive,
              last_edited_time: '2026-12-07T04:00:05.000Z',
              properties: {
                ...pageDuringArchive.properties,
                Title: { title: [{ plain_text: 'Judul Baru Hasil Revisi Manusia Mendadak' }] },
              },
            };
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async () => {
            updateCallsA++;
            return { ok: true, status: 200 };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(updateCallsA, 0, 'Must NEVER overwrite Notion page after detecting concurrent human edit during archival');
    assert.equal(raceRes.failureCategory, 'concurrency_conflict');
    assert.equal(raceRes.failureStage, 'archive_preservation');

    // 31b: Human edits block content while AI is editing -> final save detects conflict & preserves human blocks
    let pageMidAi = makeNotionPage({
      id: 'ms-human-race-2',
      title: 'Artikel Direvisi Manusia Saat AI Bekerja',
      slug: 'artikel-direvisi-saat-ai-bekerja',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Ahli Gizi Dina',
      lastEditedTime: '2026-12-07T05:00:00.000Z',
    });
    let blocksMidAi = makeHealthyBlocks(true);
    let tick31b = 1;
    let deletedBlocksMidAi = 0;

    const midAiRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T05:00:00.000Z'),
        deployHookFn: async () => false,
        persistFn: async () => ({ success: true, storageTarget: 'notion', notionPageId: 'ai-fb-31b' }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (contents.includes('ISI NASKAH ASLI')) {
              // Human modifies Notion page while AI is generating!
              pageMidAi = {
                ...pageMidAi,
                last_edited_time: '2026-12-07T05:01:30.000Z',
              };
              return { text: makeMockEditedJson({ slug: 'artikel-direvisi-saat-ai-bekerja' }) };
            }
            return { text: makeMockAiFallbackFromPrompt(contents, 'fallback-31b') };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [pageMidAi],
          fetchNotionPageFn: async () => pageMidAi,
          fetchNotionBlocksFn: async () => blocksMidAi,
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (_pid, children) => {
            blocksMidAi = [...blocksMidAi, ...hydrateMockNotionChildren(children, `b-${tick31b}`)];
            pageMidAi = { ...pageMidAi, last_edited_time: `2026-12-07T05:00:0${tick31b++}.000Z` };
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async () => {
            deletedBlocksMidAi++;
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ properties }) => {
            const nextTs = `2026-12-07T05:00:1${tick31b++}.000Z`;
            pageMidAi = {
              ...pageMidAi,
              last_edited_time: nextTs,
              properties: { ...pageMidAi.properties, ...properties },
            };
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(deletedBlocksMidAi, 0, 'Must NEVER delete human blocks when final save hits concurrency conflict');
    assert.equal(midAiRes.failureCategory, 'concurrency_conflict');
    assert.equal(midAiRes.failureStage, 'concurrency_guard');
    assert.equal(
      pageMidAi.properties['Editorial Status']?.select?.name,
      'Editing in Progress',
      'Must NOT overwrite human concurrent edit during rollback'
    );
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('32. Failure recovery refuses to overwrite newer human Editorial Status decision, and Ready to Publish works cleanly after inline archive append', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    // 32a: Human changes status to 'Draft - Manual Input' while AI fails -> rollback MUST NOT overwrite to 'Ready for AI Edit'
    let pageStatusRace = makeNotionPage({
      id: 'ms-status-race-1',
      title: 'Naskah Diubah Status Manual Saat AI Gagal',
      slug: 'naskah-diubah-status-manual',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Bidan Sari',
      lastEditedTime: '2026-12-07T06:00:00.000Z',
    });
    let blocksStatusRace = makeHealthyBlocks(true);
    let tick32 = 1;

    const statusRaceRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T06:00:00.000Z'),
        deployHookFn: async () => false,
        persistFn: async () => ({ success: true, storageTarget: 'notion', notionPageId: 'ai-fb-32a' }),
        gemini: {
          skipLiveVerification: true,
          sleepFn: async () => undefined,
          generateContentFn: async ({ contents }) => {
            if (contents.includes('ISI NASKAH ASLI')) {
              // Human decides to pull manuscript back to Draft - Manual Input!
              pageStatusRace = {
                ...pageStatusRace,
                last_edited_time: '2026-12-07T06:01:00.000Z',
                properties: {
                  ...pageStatusRace.properties,
                  'Editorial Status': { select: { name: 'Draft - Manual Input' } },
                },
              };
              const err: any = new Error('HTTP 503 Unavailable');
              err.status = 503;
              throw err;
            }
            return { text: makeMockAiFallbackFromPrompt(contents, 'fallback-32a') };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [pageStatusRace],
          fetchNotionPageFn: async () => pageStatusRace,
          fetchNotionBlocksFn: async () => blocksStatusRace,
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (_pid, children) => {
            blocksStatusRace = [...blocksStatusRace, ...hydrateMockNotionChildren(children, `r32-${tick32}`)];
            pageStatusRace = { ...pageStatusRace, last_edited_time: `2026-12-07T06:00:0${tick32++}.000Z` };
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ properties }) => {
            const nextTs = `2026-12-07T06:00:1${tick32++}.000Z`;
            pageStatusRace = {
              ...pageStatusRace,
              last_edited_time: nextTs,
              properties: { ...pageStatusRace.properties, ...properties },
            };
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(
      pageStatusRace.properties['Editorial Status']?.select?.name,
      'Draft - Manual Input',
      'Rollback MUST preserve newer human Draft - Manual Input decision!'
    );
    assert.equal(statusRaceRes.failureCategory, 'concurrency_conflict');
    assert.equal(statusRaceRes.failureStage, 'concurrency_guard');

    // 32b: Ready to Publish manuscript with inline archive timestamp bump publishes cleanly without false conflict
    let readyPage = makeNotionPage({
      id: 'ms-rtp-inline-1',
      title: 'Panduan Lengkap MPASI Gizi Seimbang Untuk Bayi',
      slug: 'panduan-lengkap-mpasi-gizi-seimbang',
      status: 'Draft',
      editorialStatus: 'Ready to Publish',
      contentSource: 'Human Written',
      author: 'Bidan Sari',
      coverUrl: 'https://images.unsplash.com/photo-1766375888258-da3f1638009c',
      lastEditedTime: '2026-12-07T07:00:00.000Z',
    });
    let readyBlocks = makeHealthyBlocks(true);
    let rtpTick = 1;

    const rtpRes = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T07:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: { skipLiveVerification: true },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [readyPage],
          fetchNotionPageFn: async () => readyPage,
          fetchNotionBlocksFn: async () => readyBlocks,
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (_pid, children) => {
            readyBlocks = [...readyBlocks, ...hydrateMockNotionChildren(children, `rtp-${rtpTick}`)];
            readyPage = { ...readyPage, last_edited_time: `2026-12-07T07:00:0${rtpTick++}.000Z` };
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ properties }) => {
            const nextTs = `2026-12-07T07:00:1${rtpTick++}.000Z`;
            readyPage = {
              ...readyPage,
              last_edited_time: nextTs,
              properties: { ...readyPage.properties, ...properties },
            };
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(rtpRes.ok, true);
    assert.equal(rtpRes.status, 'published');
    assert.equal(rtpRes.editorialAction, 'publish_ready_manuscript');
    assert.equal(readyPage.properties['Editorial Status']?.select?.name, 'Published');
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('33. Bounded recovery retries transient Notion 503 failure on first manuscript and publishes without falling back to AI', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    let page = makeNotionPage({
      id: 'ms-transient-recover-1',
      title: 'Menu MPASI Harian Kaya Zat Besi',
      slug: 'menu-mpasi-harian-kaya-zat-besi',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      contentSource: 'Human Written',
      author: 'Bidan Sari',
      lastEditedTime: '2026-12-07T08:00:00.000Z',
    });
    let blocks = makeHealthyBlocks(true);
    let tick = 1;
    let publishWriteCalls = 0;
    let fallbackCalled = false;

    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T08:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          sleepFn: async () => undefined,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH ASLI')) {
              fallbackCalled = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'fallback-not-expected-33') };
            }
            return {
              text: makeMockEditedJson({
                title: 'Menu MPASI Harian Kaya Zat Besi untuk Si Kecil',
                slug: 'menu-mpasi-harian-kaya-zat-besi',
              }),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [page],
          fetchNotionPageFn: async () => page,
          fetchNotionBlocksFn: async () => blocks,
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (_pid, children) => {
            blocks = [...blocks, ...hydrateMockNotionChildren(children, `rec-${tick}`)];
            page = { ...page, last_edited_time: `2026-12-07T08:00:0${tick++}.000Z` };
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (blockId) => {
            blocks = blocks.filter((b) => b.id !== blockId);
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ properties }) => {
            const targetEd = properties?.['Editorial Status']?.select?.name;
            if (targetEd === 'Published') {
              publishWriteCalls++;
              if (publishWriteCalls === 1) {
                return { ok: false, status: 503, error: 'HTTP 503 Notion temporary unavailable' };
              }
            }
            const nextTs = `2026-12-07T08:00:1${tick++}.000Z`;
            page = {
              ...page,
              last_edited_time: nextTs,
              properties: { ...page.properties, ...properties },
            };
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(publishWriteCalls, 2, 'Should retry transient 503 Notion publish once');
    assert.equal(res.ok, true);
    assert.equal(res.status, 'published');
    assert.equal(res.editorialAction, 'process_ready_for_ai_edit');
    assert.equal(res.recoveryAttempts, 1);
    assert.equal(res.queueAttempts?.[0]?.recoveredViaRetry, true);
    assert.equal(fallbackCalled, false);
    assert.equal(page.properties['Editorial Status']?.select?.name, 'Published');
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('34. Queue resilience: bad first manuscript progresses safely to second eligible human manuscript with no duplicate publication and skips AI fallback', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    const pages = new Map<string, any>([
      [
        'ms-q-bad-1',
        makeNotionPage({
          id: 'ms-q-bad-1',
          title: 'Naskah Pertama Terkendala Error Model',
          slug: 'naskah-pertama-terkendala',
          status: 'Draft',
          editorialStatus: 'Ready for AI Edit',
          author: 'Penulis Satu',
          lastEditedTime: '2026-12-07T09:00:00.000Z',
        }),
      ],
      [
        'ms-q-good-2',
        makeNotionPage({
          id: 'ms-q-good-2',
          title: 'Naskah Kedua Lolos Antrean Editorial',
          slug: 'naskah-kedua-lolos-antrean',
          status: 'Draft',
          editorialStatus: 'Ready for AI Edit',
          author: 'Bidan Sari',
          lastEditedTime: '2026-12-07T09:05:00.000Z',
        }),
      ],
      [
        'ms-q-waiting-3',
        makeNotionPage({
          id: 'ms-q-waiting-3',
          title: 'Naskah Ketiga Tetap Menunggu Besok',
          slug: 'naskah-ketiga-menunggu',
          status: 'Draft',
          editorialStatus: 'Ready for AI Edit',
          author: 'Ahli Gizi Dina',
          lastEditedTime: '2026-12-07T09:10:00.000Z',
        }),
      ],
    ]);
    const blocks = new Map<string, Array<Record<string, any>>>([
      ['ms-q-bad-1', makeHealthyBlocks(true)],
      ['ms-q-good-2', makeHealthyBlocks(true)],
      ['ms-q-waiting-3', makeHealthyBlocks(true)],
    ]);
    let tick = 10;
    let fallbackCalled = false;

    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-07T09:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          sleepFn: async () => undefined,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH ASLI')) {
              fallbackCalled = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'fallback-not-expected-34') };
            }
            if (contents.includes('Naskah Pertama Terkendala Error Model')) {
              const err: any = new Error('HTTP 503 Unavailable');
              err.status = 503;
              throw err;
            }
            return {
              text: makeMockEditedJson({
                title: 'Naskah Kedua Lolos Antrean Editorial Dengan Baik',
                slug: 'naskah-kedua-lolos-antrean',
              }),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (pid, children) => {
            blocks.set(pid, [...(blocks.get(pid) || []), ...hydrateMockNotionChildren(children, `q34-${tick}`)]);
            const p = pages.get(pid);
            if (p) pages.set(pid, { ...p, last_edited_time: `2026-12-07T09:00:${tick++}.000Z` });
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (blockId) => {
            for (const [pid, blks] of blocks.entries()) {
              const filtered = blks.filter((b) => b.id !== blockId);
              if (filtered.length !== blks.length) blocks.set(pid, filtered);
            }
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ pageId, properties }) => {
            const p = pages.get(pageId);
            const nextTs = `2026-12-07T09:00:${tick++}.000Z`;
            if (p) {
              pages.set(pageId, {
                ...p,
                last_edited_time: nextTs,
                properties: { ...p.properties, ...properties },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(res.ok, true);
    assert.equal(res.status, 'published');
    assert.equal(res.editorialAction, 'process_ready_for_ai_edit');
    assert.equal(res.article?.notionPageId, 'ms-q-good-2');
    assert.equal(res.article?.author, 'Bidan Sari');
    assert.equal(fallbackCalled, false, 'Priority 3 AI fallback must NOT run after second manuscript publishes');
    assert.equal(res.queueAttempts?.length, 2, 'Should stop immediately after ms-q-good-2 fills today slot');
    assert.equal(res.queueAttempts?.[0]?.pageId, 'ms-q-bad-1');
    assert.equal(res.queueAttempts?.[0]?.failureCategory, 'technical_error');
    assert.equal(res.queueAttempts?.[0]?.failureStage, 'ai_editorial_processing');
    assert.equal(res.queueAttempts?.[1]?.pageId, 'ms-q-good-2');
    assert.equal(res.queueAttempts?.[1]?.outcome, 'published');
    assert.equal(pages.get('ms-q-bad-1').properties['Editorial Status']?.select?.name, 'Ready for AI Edit');
    assert.equal(pages.get('ms-q-good-2').properties['Editorial Status']?.select?.name, 'Published');
    assert.equal(pages.get('ms-q-waiting-3').properties['Editorial Status']?.select?.name, 'Ready for AI Edit');
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('35. Queue budget guard reserves execution budget for Priority 3 AI fallback when remaining time cannot cover another human edit', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  try {
    // Constrained 45s maxDurationOverrideSec -> totalGenBudgetMs = 31_000ms (with 14s postGen reserve),
    // minAiFallbackReserveMs = 12_000ms, minEditBudget = 15_000ms:
    // First slow/held manuscript takes ~4.6s -> remaining total ~26.4s ->
    // remainingForHumanQueue ~14.4s < 15s -> skips ms-budget-2 and runs AI fallback using reserved budget!
    const page1 = makeNotionPage({
      id: 'ms-budget-1',
      title: 'Naskah Pertama Lambat Tertahan Medis',
      slug: 'naskah-pertama-lambat',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Penulis Satu',
    });
    const page2 = makeNotionPage({
      id: 'ms-budget-2',
      title: 'Naskah Kedua Tidak Sempat Karena Budget Cadangan',
      slug: 'naskah-kedua-terlewati',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Penulis Dua',
    });

    let humanEditedIds: string[] = [];
    let ms1Delayed = false;
    let aiFallbackRan = false;

    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      ignoreDailyLock: true,
      skipBacklogRecovery: true,
      _testHooks: {
        maxDurationOverrideSec: 45,
        nowFn: () => new Date('2026-12-07T10:00:00.000Z'),
        deployHookFn: async () => false,
        persistFn: async (_a, targetStatus) => ({
          success: true,
          storageTarget: 'notion',
          notionPageId: `ai-budget-fallback-${targetStatus}`,
        }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH ASLI')) {
              aiFallbackRan = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'artikel-ai-budget-reserved') };
            }
            if (
              contents.includes('Naskah Kedua Tidak Sempat Karena Budget Cadangan') ||
              contents.includes('naskah-kedua-terlewati')
            ) {
              humanEditedIds.push('ms-budget-2');
              return { text: makeMockEditedJson({ slug: 'naskah-kedua-terlewati' }) };
            }
            if (!humanEditedIds.includes('ms-budget-1')) {
              humanEditedIds.push('ms-budget-1');
            }
            if (!ms1Delayed) {
              ms1Delayed = true;
              await new Promise((r) => setTimeout(r, 4600));
            }
            return {
              text: makeMockEditedJson({
                title: 'Memberikan Madu Bayi 7 Bulan',
                slug: 'naskah-pertama-lambat',
                sections: [
                  {
                    headingH2: 'Pemberian Madu pada Bayi 7 Bulan',
                    paragraphs: [
                      `Berikan satu sendok madu murni untuk bayi 7 bulan setiap pagi. ${makeLongParagraphs(600)[0]}`,
                      ...makeLongParagraphs(250),
                    ],
                  },
                ],
                medicalRiskLevel: 'High',
              }),
            };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [page1, page2],
          fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
          fetchSchemaFn: async () => ({}),
          updateNotionPageFn: async () => ({ ok: true, status: 200 }),
          appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
          deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.deepEqual(humanEditedIds, ['ms-budget-1'], 'Should reserve budget and skip ms-budget-2 before hitting hard timeout');
    assert.equal(aiFallbackRan, true, 'Priority 3 AI fallback MUST still execute using reserved budget');
    assert.equal(res.ok, true);
    assert.equal(res.status, 'published');
    assert.equal(res.editorialAction, 'ai_fallback_generate');
    assert.equal(res.failureStage, 'queue_budget_guard');
  } finally {
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('36. Occupied daily slot skips human manuscript processing and prevents duplicate publication', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  try {
    // Seed an already-completed schedule for 2026-12-08 in local store
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(
      LOCAL_STORE_PATH,
      JSON.stringify(
        {
          logs: [],
          usedKeywords: [],
          localArticles: [],
          completedSchedules: {
            '2026-12-08': {
              scheduleDate: '2026-12-08',
              slug: 'edisi-sudah-terbit-hari-ini',
              publishedDate: '2026-12-08',
              title: 'Edisi Sudah Terbit Hari Ini',
              completedAtIso: '2026-12-08T01:05:00.000Z',
            },
          },
          manuscriptSnapshots: {},
        },
        null,
        2
      ),
      'utf-8'
    );

    const queuedPage = makeNotionPage({
      id: 'ms-slot-taken-1',
      title: 'Naskah Antrean Saat Slot Sudah Terisi',
      slug: 'naskah-antrean-slot-terisi',
      status: 'Draft',
      editorialStatus: 'Ready for AI Edit',
      author: 'Bidan Sari',
    });

    let geminiCalls = 0;
    let notionUpdateCalls = 0;

    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-08T02:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async () => {
            geminiCalls++;
            return { text: makeMockEditedJson() };
          },
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [queuedPage],
          fetchNotionBlocksFn: async () => makeHealthyBlocks(true),
          updateNotionPageFn: async () => {
            notionUpdateCalls++;
            return { ok: true, status: 200 };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(res.ok, true);
    assert.equal(res.status, 'skipped_already_published_today');
    assert.equal(geminiCalls, 0, 'Must NEVER invoke Gemini when today schedule slot is already filled');
    assert.equal(notionUpdateCalls, 0, 'Must NEVER mutate queued human manuscripts when today slot is filled');
  } finally {
    if (priorStore !== null) {
      await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    } else {
      await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
    }
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

function createMockHttpsRequestFactory(params: {
  simulateAutoSelectFamilyAllTrue: boolean;
  responder: (
    url: URL,
    opts: any
  ) => { statusCode: number; headers?: Record<string, string>; body?: string; error?: Error };
}) {
  const capturedCalls: Array<{
    hostname: string;
    servername?: string;
    lookupResult?: any;
  }> = [];

  const httpsRequestFn = ((urlOrString: any, optionsOrCb: any, maybeCb?: any) => {
    const parsed = urlOrString instanceof URL ? urlOrString : new URL(String(urlOrString));
    const opts = typeof optionsOrCb === 'function' ? {} : optionsOrCb || {};
    const cb = typeof optionsOrCb === 'function' ? optionsOrCb : maybeCb;

    const req = new EventEmitter() as any;
    req.destroyed = false;
    req.destroy = () => {
      req.destroyed = true;
    };
    req.end = () => {
      queueMicrotask(() => {
        // Simulate Node 20/24 net.connect calling custom opts.lookup
        let lookupErr: any = null;
        let lookupVal: any = undefined;
        let lookupFamily: any = undefined;
        if (typeof opts.lookup === 'function') {
          if (params.simulateAutoSelectFamilyAllTrue) {
            opts.lookup(parsed.hostname, { all: true }, (err: any, entries: any) => {
              lookupErr = err;
              lookupVal = entries;
            });
            // Exactly reproduces Node v24.22.3 net/autoSelectFamily crash if lookup ignores options.all === true
            if (!Array.isArray(lookupVal) || !lookupVal[0]?.address) {
              const typeErr: any = new TypeError(`Invalid IP address: ${String(lookupVal?.[0]?.address)}`);
              typeErr.code = 'ERR_INVALID_IP_ADDRESS';
              req.emit('error', typeErr);
              return;
            }
          } else {
            opts.lookup(parsed.hostname, { all: false }, (err: any, addr: any, fam: any) => {
              lookupErr = err;
              lookupVal = addr;
              lookupFamily = fam;
            });
            if (typeof lookupVal !== 'string' || !lookupVal) {
              const typeErr: any = new TypeError(`Invalid IP address: ${String(lookupVal)}`);
              typeErr.code = 'ERR_INVALID_IP_ADDRESS';
              req.emit('error', typeErr);
              return;
            }
          }
        }
        if (lookupErr) {
          req.emit('error', lookupErr);
          return;
        }

        capturedCalls.push({
          hostname: parsed.hostname,
          servername: opts.servername,
          lookupResult: params.simulateAutoSelectFamilyAllTrue ? lookupVal : { address: lookupVal, family: lookupFamily },
        });

        const outcome = params.responder(parsed, opts);
        if (outcome.error) {
          req.emit('error', outcome.error);
          return;
        }

        const resStream = new PassThrough() as any;
        resStream.statusCode = outcome.statusCode;
        resStream.headers = outcome.headers || { 'content-type': 'text/html; charset=utf-8' };
        if (typeof cb === 'function') cb(resStream);
        if (outcome.body) resStream.write(Buffer.from(outcome.body, 'utf8'));
        resStream.end();
      });
    };
    return req;
  }) as any;

  return { httpsRequestFn, capturedCalls };
}

test('37. DNS lookup callback handles Node v24 autoSelectFamily options.all = true by returning array of { address, family }', async () => {
  let cbErr: unknown;
  let cbEntries: unknown;
  resolvePinnedDnsLookupCallback(
    '104.18.12.34',
    4,
    'www.idai.or.id',
    { all: true },
    (err: unknown, entries: unknown) => {
      cbErr = err;
      cbEntries = entries;
    }
  );
  assert.equal(cbErr, null);
  assert.deepEqual(cbEntries, [{ address: '104.18.12.34', family: 4 }]);

  // Simulate Node 24 autoSelectFamily calling https.request -> opts.lookup(host, { all: true }, cb)
  const mockHttps = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: true,
    responder: () => ({
      statusCode: 200,
      body: '<html><head><title>IDAI MPASI</title></head><body><p>Pedoman resmi pemberian makanan pendamping ASI (MPASI) protein hewani sesuai usia bayi menurut IDAI.</p></body></html>',
    }),
  });

  const summary = await verifyExternalReferencesSafely({
    references: [
      {
        organization: 'IDAI',
        title: 'Pemberian MPASI',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
    manuscriptText: 'Panduan MPASI protein hewani untuk bayi.',
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      httpsRequestFn: mockHttps.httpsRequestFn,
      sleepFn: async () => undefined,
    },
  });

  assert.equal(summary.verifiedCount, 1);
  assert.equal(summary.hasInfrastructureError, false);
  assert.deepEqual(mockHttps.capturedCalls[0]?.lookupResult, [{ address: '104.18.12.34', family: 4 }]);
});

test('38. DNS lookup callback handles options.all = false and omitted options with (null, address, family)', async () => {
  let errFalse: unknown;
  let addrFalse: unknown;
  let famFalse: unknown;
  resolvePinnedDnsLookupCallback(
    '2606:4700:4700::1111',
    6,
    'www.who.int',
    { all: false },
    (err: unknown, address: unknown, family: unknown) => {
      errFalse = err;
      addrFalse = address;
      famFalse = family;
    }
  );
  assert.equal(errFalse, null);
  assert.equal(addrFalse, '2606:4700:4700::1111');
  assert.equal(famFalse, 6);

  let errOmitted: unknown;
  let addrOmitted: unknown;
  let famOmitted: unknown;
  resolvePinnedDnsLookupCallback(
    '104.18.12.34',
    4,
    'www.who.int',
    ((err: unknown, address: unknown, family: unknown) => {
      errOmitted = err;
      addrOmitted = address;
      famOmitted = family;
    }) as any
  );
  assert.equal(errOmitted, null);
  assert.equal(addrOmitted, '104.18.12.34');
  assert.equal(famOmitted, 4);

  const mockHttps = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: false,
    responder: () => ({
      statusCode: 200,
      body: '<html><head><title>WHO Infant Feeding</title></head><body><p>WHO complementary feeding recommendations and iron-rich animal-source foods for infants 6-23 months.</p></body></html>',
    }),
  });

  const pinnedRes = await fetchHttpsWithPinnedDns({
    initialUrl: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
    validateUrlFn: validateReferenceUrlSafety,
    dnsLookupFn: async () => ['104.18.12.34'],
    httpsRequestFn: mockHttps.httpsRequestFn,
  });

  assert.equal(pinnedRes.ok, true);
  assert.deepEqual(mockHttps.capturedCalls[0]?.lookupResult, { address: '104.18.12.34', family: 4 });
});

test('39. DNS pinning, SNI servername preservation, and SSRF protection block private IPs, untrusted domains, and unsafe redirects', async () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('104.18.12.34'), false);

  const privateDns = await fetchHttpsWithPinnedDns({
    initialUrl: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
    validateUrlFn: validateReferenceUrlSafety,
    dnsLookupFn: async () => ['127.0.0.1'],
  });
  assert.equal(privateDns.ok, false);
  assert.equal(privateDns.failureCategory, 'untrusted_or_unsafe_url');

  const untrustedDomain = await fetchHttpsWithPinnedDns({
    initialUrl: 'https://evil-untrusted-site.example/mpasi',
    validateUrlFn: validateReferenceUrlSafety,
    dnsLookupFn: async () => ['104.18.12.34'],
  });
  assert.equal(untrustedDomain.ok, false);
  assert.equal(untrustedDomain.failureCategory, 'untrusted_or_unsafe_url');

  const redirectMock = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: true,
    responder: () => ({
      statusCode: 302,
      headers: { location: 'http://169.254.169.254/latest/meta-data/' },
    }),
  });

  const redirectBlocked = await fetchHttpsWithPinnedDns({
    initialUrl: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
    validateUrlFn: validateReferenceUrlSafety,
    dnsLookupFn: async () => ['104.18.12.34'],
    httpsRequestFn: redirectMock.httpsRequestFn,
  });
  assert.equal(redirectBlocked.ok, false);
  assert.equal(redirectBlocked.failureCategory, 'untrusted_or_unsafe_url');
  assert.equal(redirectMock.capturedCalls[0]?.servername, 'www.idai.or.id');
});

test('40. Reference failure classification separates infrastructure errors from topic mismatch and retries transient/infra glitches boundedly', async () => {
  assert.equal(
    classifyReferenceFetchFailure({ reason: '[ERR_INVALID_IP_ADDRESS] Invalid IP address: undefined' }),
    'internal_infrastructure_error'
  );
  assert.equal(
    classifyReferenceFetchFailure({ httpStatus: 503, reason: 'Referensi mengembalikan HTTP 503.' }),
    'transient_network_error'
  );
  assert.equal(
    classifyReferenceFetchFailure({ httpStatus: 404, reason: 'Referensi mengembalikan HTTP 404.' }),
    'broken_or_unavailable_url'
  );
  assert.equal(
    classifyReferenceFetchFailure({ reason: 'Domain tidak trusted', isSafetyRejected: true }),
    'untrusted_or_unsafe_url'
  );

  // Bounded retry: 1st attempt fails with transient 503, 2nd fails with TypeError ERR_INVALID_IP_ADDRESS, 3rd succeeds!
  let attempt = 0;
  const retryHttps = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: true,
    responder: () => {
      attempt++;
      if (attempt === 1) {
        return { statusCode: 503, body: 'Temporarily Unavailable' };
      }
      if (attempt === 2) {
        const err: any = new TypeError('Invalid IP address: undefined');
        err.code = 'ERR_INVALID_IP_ADDRESS';
        return { statusCode: 0, error: err };
      }
      return {
        statusCode: 200,
        body: '<html><head><title>WHO Complementary Feeding</title></head><body><p>WHO guidelines for infant complementary feeding, iron, and protein hewani MPASI.</p></body></html>',
      };
    },
  });

  const recoveredSummary = await verifyExternalReferencesSafely({
    references: [
      {
        organization: 'WHO',
        title: 'Infant and Young Child Feeding',
        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
      },
    ],
    manuscriptText: 'Panduan MPASI zat besi dan protein hewani.',
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      httpsRequestFn: retryHttps.httpsRequestFn,
      sleepFn: async () => undefined,
    },
  });

  assert.equal(attempt, 3);
  assert.equal(recoveredSummary.verifiedCount, 1);
  assert.equal(recoveredSummary.hasInfrastructureError, false);
  assert.equal(recoveredSummary.results[0]?.retryCount, 2);

  // Persistent infra error must classify into internal_infrastructure_error & warnings (NOT source_relevance_mismatch or reference_topic_mismatch!)
  const persistentInfraHttps = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: true,
    responder: () => {
      const err: any = new TypeError('Invalid IP address: undefined');
      err.code = 'ERR_INVALID_IP_ADDRESS';
      return { statusCode: 0, error: err };
    },
  });

  const persistentInfraSummary = await verifyExternalReferencesSafely({
    references: [
      {
        organization: 'WHO',
        title: 'Infant and Young Child Feeding',
        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
      },
    ],
    manuscriptText: 'Manfaat protein hewani untuk MPASI bayi.',
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      httpsRequestFn: persistentInfraHttps.httpsRequestFn,
      sleepFn: async () => undefined,
    },
  });

  assert.equal(persistentInfraSummary.verifiedCount, 0);
  assert.equal(persistentInfraSummary.infrastructureErrorCount, 1);
  assert.equal(persistentInfraSummary.hasInfrastructureError, true);
  assert.equal(persistentInfraSummary.failures.length, 0);
  assert.equal(persistentInfraSummary.results[0]?.failureCategory, 'internal_infrastructure_error');

  const qcRisk = assessPediatricMedicalRisk({
    title: 'Manfaat Otak Sapi untuk MPASI & Tips Mengolahnya yang Aman',
    excerpt: 'Panduan mengolah otak sapi untuk MPASI si kecil dengan aman.',
    contentHtml: '<p>Panduan MPASI protein hewani.</p>',
    category: 'Nutrisi Bayi',
    references: [
      {
        organization: 'WHO',
        title: 'Infant and Young Child Feeding',
        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
      },
    ],
    referenceVerification: persistentInfraSummary,
  });
  assert.ok(qcRisk.matchedRules.includes('reference_verifier_infra_error'));
  assert.equal(qcRisk.matchedRules.includes('reference_topic_mismatch'), false);
});

test('41. Automatic recovery processes Cindy Dec 8 incident manuscripts, preserves Notion Page ID/Author/Archive, fills Dec 9 before AI fallback, and bounds retries', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  try {
    const cindyPage1Id = PRIORITY_INFRA_RECOVERY_PAGE_IDS[0]; // 42e34334-c650-8037-be94-c08c7109e517
    const cindyPage2Id = PRIORITY_INFRA_RECOVERY_PAGE_IDS[1]; // 42834334-c650-80c6-bd6b-f8e2ab5ff3b2

    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(
      LOCAL_STORE_PATH,
      JSON.stringify(
        {
          logs: [
            {
              id: 'log-dec8-cindy-1',
              timestampIso: '2026-12-08T01:02:00.000Z',
              dateWIB: '2026-12-08',
              timeWIB: '08.02.00',
              mode: 'daily',
              status: 'qc_failed_revision_needed',
              contentSource: 'Human + AI Edited',
              editorialAction: 'process_ready_for_ai_edit',
              manuscriptPageId: cindyPage1Id,
              notionPageId: cindyPage1Id,
              attempts: 1,
              qcFailures: [
                'Jumlah kata artikel terlalu pendek (488 kata).',
                'Seluruh URL referensi kesehatan gagal diakses: Invalid IP address: undefined',
              ],
              message: 'Gagal memproses naskah Cindy: Invalid IP address: undefined',
            },
            {
              id: 'log-dec8-cindy-2',
              timestampIso: '2026-12-08T01:03:00.000Z',
              dateWIB: '2026-12-08',
              timeWIB: '08.03.00',
              mode: 'daily',
              status: 'pending_editorial_review',
              contentSource: 'Human + AI Edited',
              editorialAction: 'process_ready_for_ai_edit',
              manuscriptPageId: cindyPage2Id,
              notionPageId: cindyPage2Id,
              attempts: 1,
              qcFailures: [
                'Seluruh URL referensi kesehatan gagal diakses/diverifikasi live oleh server dan memerlukan tinjauan editor.',
              ],
              message: 'Hold referensi Cindy 2: Invalid IP address: undefined',
            },
          ],
          usedKeywords: [],
          localArticles: [],
          completedSchedules: {
            '2026-12-08': {
              scheduleDate: '2026-12-08',
              slug: 'edisi-ai-fallback-8-desember',
              publishedDate: '2026-12-08',
              title: 'Edisi Reguler 8 Desember 2026',
              completedAtIso: '2026-12-08T01:05:00.000Z',
            },
          },
          manuscriptSnapshots: {},
        },
        null,
        2
      ),
      'utf-8'
    );

    const buildCindyPage = (opts: {
      id: string;
      title: string;
      slug: string;
      editorialStatus: string;
      reviewNotes: string;
      lastEditedTime: string;
    }) => ({
      id: opts.id,
      created_time: '2026-12-07T10:00:00.000Z',
      last_edited_time: opts.lastEditedTime,
      properties: {
        Title: { title: [{ plain_text: opts.title }] },
        Slug: { rich_text: [{ plain_text: opts.slug }] },
        Category: { select: { name: 'Nutrisi Bayi' } },
        Tags: { multi_select: [{ name: 'MPASI' }, { name: 'Protein Hewani' }] },
        Status: { select: { name: 'Draft' } },
        'Editorial Status': { select: { name: opts.editorialStatus } },
        'Content Source': { select: { name: 'Human + AI Edited' } },
        'Medical Risk Level': { select: { name: 'Medium' } },
        'Review Notes': { rich_text: [{ plain_text: opts.reviewNotes }] },
        'Original Title': { rich_text: [{ plain_text: opts.title }] },
        'Original Content': { rich_text: [{ plain_text: makeLongParagraphs(480).join('\n\n') }] },
        Author: { rich_text: [{ plain_text: 'Cindy' }] },
        'Focus Keyword': { rich_text: [{ plain_text: 'manfaat otak sapi untuk mpasi' }] },
        'SEO Title': { rich_text: [{ plain_text: `${opts.title} — SobatBunda`.slice(0, 68) }] },
        'SEO Description': {
          rich_text: [
            {
              plain_text:
                'Panduan lengkap manfaat otak sapi untuk mpasi si kecil serta tips mengolahnya yang aman, higienis, dan bergizi seimbang sesuai anjuran IDAI.',
            },
          ],
        },
      },
    });

    const pages = new Map<string, any>([
      [
        cindyPage1Id,
        buildCindyPage({
          id: cindyPage1Id,
          title: 'Manfaat Otak Sapi untuk MPASI & Tips Mengolahnya yang Aman',
          slug: 'manfaat-otak-sapi-untuk-mpasi-aman',
          editorialStatus: 'QC Failed / Revision Needed',
          reviewNotes:
            'Jumlah kata artikel terlalu pendek (488 kata) | Seluruh URL referensi kesehatan gagal diakses/diverifikasi live (Invalid IP address: undefined).',
          lastEditedTime: '2026-12-08T01:02:00.000Z',
        }),
      ],
      [
        cindyPage2Id,
        buildCindyPage({
          id: cindyPage2Id,
          title: 'Kesalahan Umum Saat Memberikan MPASI Penambah Berat Badan dan Cara Mengatasinya',
          slug: 'kesalahan-umum-mpasi-penambah-berat-badan',
          editorialStatus: 'Pending Editorial Review',
          reviewNotes:
            'Seluruh URL referensi kesehatan gagal diakses/diverifikasi live oleh server dan memerlukan tinjauan editor.',
          lastEditedTime: '2026-12-08T01:03:00.000Z',
        }),
      ],
    ]);

    const blocks = new Map<string, Array<Record<string, any>>>([
      [cindyPage1Id, makeHealthyBlocks(true)],
      [cindyPage2Id, makeHealthyBlocks(true)],
    ]);

    const verifiedHttps = createMockHttpsRequestFactory({
      simulateAutoSelectFamilyAllTrue: true,
      responder: () => ({
        statusCode: 200,
        body: '<html><head><title>IDAI & WHO Complementary Feeding Guidelines</title></head><body><p>Panduan WHO dan IDAI tentang MPASI, protein hewani, zat besi, berat badan bayi, serta keamanan pengolahan pangan anak.</p></body></html>',
      }),
    });

    let aiFallbackCalled = false;
    let tick = 10;

    // Regular Dec 9 2026 08:00 WIB slot (01:00 UTC)
    const dec9Res = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-09T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            if (!contents.includes('ISI NASKAH')) {
              aiFallbackCalled = true;
              return { text: makeMockAiFallbackFromPrompt(contents, 'ai-fallback-not-needed') };
            }
            return {
              text: makeMockEditedJson({
                title: 'Manfaat Otak Sapi untuk MPASI dan Tips Mengolahnya yang Aman',
                slug: 'manfaat-otak-sapi-untuk-mpasi-aman',
                focusKeyword: 'manfaat otak sapi untuk mpasi',
                sections: [
                  {
                    headingH2: 'Kandungan Gizi Otak Sapi dalam Menu MPASI Bayi',
                    paragraphs: makeLongParagraphs(360),
                  },
                  {
                    headingH2: 'Cara Memilih dan Mengolah Otak Sapi agar Aman untuk Si Kecil',
                    paragraphs: [
                      ...makeLongParagraphs(340),
                      `Bunda juga bisa mengombinasikan variasi lauk sehat dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sesuai usia si kecil.`,
                    ],
                  },
                ],
                references: [
                  {
                    organization: 'World Health Organization (WHO)',
                    title: 'Infant and Young Child Feeding',
                    url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
                  },
                  {
                    organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
                    title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
                    url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
                  },
                ],
              }),
            };
          },
        },
        editorialHooks: {
          referenceVerifier: {
            dnsLookupFn: async () => ['104.18.12.34'],
            httpsRequestFn: verifiedHttps.httpsRequestFn,
            sleepFn: async () => undefined,
          },
        },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (pid, children) => {
            blocks.set(pid, [...(blocks.get(pid) || []), ...hydrateMockNotionChildren(children, `cindy-${tick}`)]);
            const p = pages.get(pid);
            if (p) pages.set(pid, { ...p, last_edited_time: `2026-12-09T01:00:${tick++}.000Z` });
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (bid) => {
            for (const [pid, blks] of blocks.entries()) {
              const next = blks.filter((b) => b.id !== bid);
              if (next.length !== blks.length) blocks.set(pid, next);
            }
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ pageId, properties }) => {
            const p = pages.get(pageId);
            const nextTs = `2026-12-09T01:00:${tick++}.000Z`;
            if (p) {
              pages.set(pageId, {
                ...p,
                last_edited_time: nextTs,
                properties: { ...p.properties, ...properties },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(dec9Res.ok, true);
    assert.equal(dec9Res.status, 'published');
    assert.equal(dec9Res.scheduledDate, '2026-12-09');
    assert.equal(dec9Res.publishedDate, '2026-12-09');
    assert.equal(dec9Res.article?.notionPageId, cindyPage1Id, 'Must preserve exact Notion Page ID without duplicate creation');
    assert.equal(dec9Res.article?.author, 'Cindy', 'Must preserve Cindy author attribution');
    assert.equal(dec9Res.editorialAction, 'process_ready_for_ai_edit');
    assert.equal(aiFallbackCalled, false, 'Must skip AI fallback when Cindy manuscript fills Dec 9 slot');
    assert.ok((dec9Res.article?.wordCount || 0) >= 650, 'Recovered body word count should reach 650-750 range');
    assert.equal(pages.get(cindyPage2Id).properties['Editorial Status']?.select?.name, 'Pending Editorial Review', 'Only 1 article/day: Cindy 2 stays queued for next slot');

    // Bounded recovery attempt cap verification
    const exhaustedLogs: AutomationRunLog[] = [
      {
        id: 'r1',
        timestampIso: '2026-12-09T01:00:00.000Z',
        dateWIB: '2026-12-09',
        timeWIB: '08.00.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: cindyPage2Id,
        infraRecoveryAttempt: true,
        attempts: 1,
        error: 'Invalid IP address: undefined',
        message: 'retry 1',
      },
      {
        id: 'r2',
        timestampIso: '2026-12-09T01:10:00.000Z',
        dateWIB: '2026-12-09',
        timeWIB: '08.10.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: cindyPage2Id,
        infraRecoveryAttempt: true,
        attempts: 1,
        error: 'Invalid IP address: undefined',
        message: 'retry 2',
      },
    ];
    const capped = assessManuscriptInfraRecoveryEligibility(
      parseNotionPageToManuscript(pages.get(cindyPage2Id), makeHealthyBlocks(true)),
      exhaustedLogs,
      Date.parse('2026-12-09T02:00:00.000Z')
    );
    assert.equal(capped.eligible, false);
    assert.equal(capped.reason, 'max_recovery_attempts_reached');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('42. 488-word article triggers targeted self-correction expanding body (excluding references) into 650-750 word target', async () => {
  const shortPage = makeNotionPage({
    id: PRIORITY_INFRA_RECOVERY_PAGE_IDS[0],
    title: 'Manfaat Otak Sapi untuk MPASI dan Tips Mengolahnya yang Aman',
    slug: 'manfaat-otak-sapi-mpasi-aman',
    editorialStatus: 'Ready for AI Edit',
    author: 'Cindy',
    focusKeyword: 'manfaat otak sapi mpasi',
  });
  const ms = parseNotionPageToManuscript(shortPage, makeHealthyBlocks(true));
  const capturedPrompts: string[] = [];
  let pass = 0;

  const result = await processHumanManuscriptWithAI({
    manuscript: ms,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-09',
    publishedDateWIB: '2026-12-09',
    dryRun: false,
    allowAutoPublish: true,
    _testHooks: {
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }) => {
          capturedPrompts.push(contents);
          pass++;
          const buildExactWords = (wordCountTarget: number): string[] => {
            const baseWords =
              'Pemberian MPASI bergizi seimbang untuk si kecil membantu memenuhi kebutuhan zat besi, protein hewani, asam lemak esensial, dan vitamin harian sesuai pedoman resmi IDAI serta WHO agar Bunda lebih tenang mendampingi tumbuh kembang optimal di rumah.'.split(
                /\s+/
              );
            const picked: string[] = [];
            for (let i = 0; i < wordCountTarget; i++) {
              picked.push(baseWords[i % baseWords.length]);
            }
            const mid = Math.floor(picked.length / 2);
            return [picked.slice(0, mid).join(' '), picked.slice(mid).join(' ')];
          };
          if (pass === 1) {
            // Pass 0 emits ~488 body words (< 500 floor!)
            return {
              text: makeMockEditedJson({
                title: 'Manfaat Otak Sapi untuk MPASI dan Tips Mengolahnya yang Aman',
                slug: 'manfaat-otak-sapi-mpasi-aman',
                focusKeyword: 'manfaat otak sapi mpasi',
                sections: [
                  {
                    headingH2: 'Nutrisi Otak Sapi untuk Bayi',
                    paragraphs: buildExactWords(230),
                  },
                  {
                    headingH2: 'Cara Mengolah yang Higienis untuk Si Kecil',
                    paragraphs: [
                      ...buildExactWords(230),
                      `Bunda bisa mengeksplorasi <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sebagai pelengkap.`,
                    ],
                  },
                ],
              }),
            };
          }
          // Pass 1 responds cleanly inside 650-750 body words
          return {
            text: makeMockEditedJson({
              title: 'Manfaat Otak Sapi untuk MPASI dan Tips Mengolahnya yang Aman',
              slug: 'manfaat-otak-sapi-mpasi-aman',
              focusKeyword: 'manfaat otak sapi mpasi',
              sections: [
                {
                  headingH2: 'Nutrisi Otak Sapi dalam Menu MPASI Pertama Si Kecil',
                  paragraphs: buildExactWords(340),
                },
                {
                  headingH2: 'Panduan Memilih, Membersihkan, dan Memasak Otak Sapi',
                  paragraphs: [
                    ...buildExactWords(340),
                    `Lengkapi juga jadwal harian bersama <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sesuai tahapan tekstur bayi.`,
                  ],
                },
              ],
            }),
          };
        },
      },
      referenceVerifier: {
        dnsLookupFn: async () => ['104.18.12.34'],
        fetchFn: async () =>
          new Response(
            '<html><head><title>IDAI MPASI</title></head><body><p>Panduan IDAI MPASI bayi tentang protein hewani dan zat besi.</p></body></html>',
            { status: 200, headers: { 'content-type': 'text/html' } }
          ),
      },
    },
  });

  assert.equal(pass, 2, 'Self-correction must run a targeted second pass for 488-word body');
  assert.ok(capturedPrompts[1].includes('650–750 kata'), 'Self-correction prompt must state 650-750 target');
  assert.ok(capturedPrompts[1].includes('kekurangan'), 'Self-correction prompt must specify exact word deficit');

  const pureBodyWords = countEditorialBodyWords(result.article.contentHtml);
  const fullHtmlWithRefsWords = countEditorialBodyWords(
    result.article.contentHtml.replace(/class="article-references"/g, 'class="included-in-naive-count"')
  );
  assert.equal(result.article.wordCount, pureBodyWords, 'Stored wordCount must strictly exclude <section class="article-references">');
  assert.ok(fullHtmlWithRefsWords > pureBodyWords, 'References section must exist separately from counted body words');
  assert.ok(pureBodyWords >= 650 && pureBodyWords <= 780, `Expected expanded body near 650-750 words, got ${pureBodyWords}`);
  assert.equal(result.targetEditorialStatus, 'Published');
});

test('43. Genuine Medium and High pediatric medical risks stay held even when all references verify 100%, and Medical Hold is never auto-recovered', async () => {
  const verifiedRefHook = {
    dnsLookupFn: async () => ['104.18.12.34'],
    fetchFn: async () =>
      new Response(
        '<html><head><title>WHO & IDAI Pediatric Guidance</title></head><body><p>WHO complementary feeding, choking hazards, honey botulism under 12 months, and food allergy management guidance.</p></body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } }
      ),
  };

  // 43a. Genuine Medium Risk (allergy management without cure claim) -> Pending Editorial Review
  const mediumMs = parseNotionPageToManuscript(
    makeNotionPage({
      id: 'ms-genuine-med-1',
      title: 'Mengenali Gejala Alergi Susu Sapi pada Bayi Saat MPASI',
      slug: 'mengenali-gejala-alergi-susu-sapi-bayi',
      editorialStatus: 'Ready for AI Edit',
      author: 'Cindy',
      focusKeyword: 'alergi susu sapi bayi mpasi',
    }),
    makeHealthyBlocks(true)
  );
  const medOut = await processHumanManuscriptWithAI({
    manuscript: mediumMs,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-09',
    publishedDateWIB: '2026-12-09',
    dryRun: false,
    allowAutoPublish: true,
    _testHooks: {
      referenceVerifier: verifiedRefHook,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({
          text: makeMockEditedJson({
            title: 'Mengenali Gejala Alergi Susu Sapi pada Bayi Saat MPASI',
            slug: 'mengenali-gejala-alergi-susu-sapi-bayi',
            focusKeyword: 'alergi susu sapi bayi mpasi',
            sections: [
              {
                headingH2: 'Tanda Awal Alergi Susu Sapi yang Perlu Diwaspadai Bunda',
                paragraphs: [
                  `Reaksi alergi susu sapi pada masa MPASI memerlukan evaluasi dokter anak untuk memastikan diagnosa yang tepat. ${makeLongParagraphs(340)[0]}`,
                  ...makeLongParagraphs(330),
                ],
              },
              {
                headingH2: 'Langkah Penanganan Awal yang Aman',
                paragraphs: [
                  `Konsultasikan pola makan bersama <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sebagai alternatif lauk bebas susu.`,
                ],
              },
            ],
          }),
        }),
      },
    },
  });
  assert.equal(medOut.referenceVerification.allVerified, true);
  assert.equal(medOut.medicalRiskLevel, 'Medium');
  assert.equal(medOut.targetEditorialStatus, 'Pending Editorial Review');
  assert.equal(medOut.legacyStatus, 'Draft');

  // 43b. Genuine High Risk (honey under 12m without prohibition) -> Medical Hold even when references pass 100%
  const highOut = await processHumanManuscriptWithAI({
    manuscript: mediumMs,
    existingCatalog: [],
    scheduledDateWIB: '2026-12-09',
    publishedDateWIB: '2026-12-09',
    dryRun: false,
    allowAutoPublish: true,
    _testHooks: {
      referenceVerifier: verifiedRefHook,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({
          text: makeMockEditedJson({
            title: 'Memberikan Madu Murni untuk Bayi 8 Bulan',
            slug: 'madu-untuk-bayi-8-bulan-test',
            focusKeyword: 'madu bayi 8 bulan',
            medicalRiskLevel: 'High',
            sections: [
              {
                headingH2: 'Madu dalam Menu Harian Bayi 8 Bulan',
                paragraphs: [
                  `Bunda dapat mencampur madu murni untuk bayi usia 8 bulan ke dalam bubur pagi. ${makeLongParagraphs(650)[0]}`,
                  ...makeLongParagraphs(340),
                ],
              },
              {
                headingH2: 'Alternatif Pemanis Alami',
                paragraphs: [`Lihat juga <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a>.`],
              },
            ],
          }),
        }),
      },
    },
  });
  assert.equal(highOut.referenceVerification.allVerified, true);
  assert.equal(highOut.medicalRiskLevel, 'High');
  assert.equal(highOut.targetEditorialStatus, 'Medical Hold');
  assert.equal(highOut.legacyStatus, 'Draft');

  // 43c. Medical Hold manuscript is NEVER eligible for automatic infra recovery even if logs mention Invalid IP address
  const medicalHoldPage = makeNotionPage({
    id: 'ms-med-hold-locked',
    title: 'Naskah Dengan Medical Hold Permanen',
    slug: 'naskah-medical-hold-permanen',
    editorialStatus: 'Medical Hold',
    contentSource: 'Human + AI Edited',
    author: 'Cindy',
  });
  (medicalHoldPage.properties as any)['Medical Risk Level'] = { select: { name: 'High' } };
  (medicalHoldPage.properties as any)['Review Notes'] = {
    rich_text: [{ plain_text: 'Invalid IP address: undefined | Botulisme madu < 12 bulan' }],
  };
  const holdEligibility = assessManuscriptInfraRecoveryEligibility(
    parseNotionPageToManuscript(medicalHoldPage, makeHealthyBlocks(true)),
    [],
    Date.now()
  );
  assert.equal(holdEligibility.eligible, false);
  assert.equal(holdEligibility.reason, 'medical_hold_preserved');
});

test('44. Occupied Dec 8 slot prevents extra publication in both daily and process-human-queue while advancing passing recovered draft for Dec 9', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  try {
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(
      LOCAL_STORE_PATH,
      JSON.stringify(
        {
          logs: [],
          usedKeywords: [],
          localArticles: [],
          completedSchedules: {
            '2026-12-08': {
              scheduleDate: '2026-12-08',
              slug: 'artikel-sudah-tayang-8-desember',
              publishedDate: '2026-12-08',
              title: 'Artikel Resmi 8 Desember',
              completedAtIso: '2026-12-08T01:05:00.000Z',
            },
          },
          manuscriptSnapshots: {},
        },
        null,
        2
      ),
      'utf-8'
    );

    const cindyRecoveryPage = makeNotionPage({
      id: PRIORITY_INFRA_RECOVERY_PAGE_IDS[0],
      title: 'Manfaat Otak Sapi untuk MPASI & Tips Mengolahnya yang Aman',
      slug: 'manfaat-otak-sapi-mpasi-queue-dec8',
      status: 'Draft',
      editorialStatus: 'QC Failed / Revision Needed',
      contentSource: 'Human + AI Edited',
      author: 'Cindy',
      lastEditedTime: '2026-12-08T01:15:00.000Z',
    });
    (cindyRecoveryPage.properties as any)['Review Notes'] = {
      rich_text: [{ plain_text: 'Invalid IP address: undefined' }],
    };

    const pages = new Map<string, any>([[cindyRecoveryPage.id, cindyRecoveryPage]]);
    const blocks = new Map<string, Array<Record<string, any>>>([[cindyRecoveryPage.id, makeHealthyBlocks(true)]]);
    let tick = 10;

    // 44a. Running process-human-queue on Dec 8 AFTER Dec 8 slot is already filled upgrades to Ready to Publish (Draft, NO scheduledDate for Dec 8)
    const queueRes = await runEditorialWorkflowAction({
      mode: 'process-human-queue',
      _testHooks: {
        nowFn: () => new Date('2026-12-08T06:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async () => ({
            text: makeMockEditedJson({
              title: 'Manfaat Otak Sapi untuk MPASI dan Panduan Mengolah yang Aman',
              slug: 'manfaat-otak-sapi-mpasi-queue-dec8',
              sections: [
                { headingH2: 'Nutrisi Otak Sapi', paragraphs: makeLongParagraphs(360) },
                {
                  headingH2: 'Cara Pengolahan Aman',
                  paragraphs: [
                    ...makeLongParagraphs(340),
                    `Lihat <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a>.`,
                  ],
                },
              ],
            }),
          }),
        },
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (pid, children) => {
            blocks.set(pid, [...(blocks.get(pid) || []), ...hydrateMockNotionChildren(children, `q44-${tick}`)]);
            const p = pages.get(pid);
            if (p) pages.set(pid, { ...p, last_edited_time: `2026-12-08T06:00:${tick++}.000Z` });
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (bid) => {
            for (const [pid, blks] of blocks.entries()) {
              const next = blks.filter((b) => b.id !== bid);
              if (next.length !== blks.length) blocks.set(pid, next);
            }
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ pageId, properties }) => {
            const p = pages.get(pageId);
            const nextTs = `2026-12-08T06:00:${tick++}.000Z`;
            if (p) {
              pages.set(pageId, {
                ...p,
                last_edited_time: nextTs,
                properties: { ...p.properties, ...properties },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(queueRes.ok, true);
    assert.equal(queueRes.editorialStatus, 'Ready to Publish');
    assert.equal(queueRes.article?.status, 'Draft', 'Must NOT publish extra article on occupied Dec 8');
    assert.equal(queueRes.scheduledDate, undefined, 'Must NOT assign scheduledDate 2026-12-08');

    // 44b. Ready to Publish manuscript CANNOT force-publish onto Dec 8 either
    const dec8BlockedRtp = await runEditorialWorkflowAction({
      mode: 'process-human-queue',
      pageId: cindyRecoveryPage.id,
      _testHooks: {
        nowFn: () => new Date('2026-12-08T07:00:00.000Z'),
        deployHookFn: async () => false,
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });
    assert.equal(dec8BlockedRtp.status, 'skipped_already_published_today');
    assert.equal(pages.get(cindyRecoveryPage.id).properties['Editorial Status']?.select?.name, 'Ready to Publish');

    // 44c. On Dec 9 2026 08:00 WIB, Priority 1 immediately publishes the Ready to Publish manuscript for 2026-12-09!
    const dec9Publish = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-09T01:00:00.000Z'),
        deployHookFn: async () => false,
        editorialHooks: { skipLiveNetworkChecks: true },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          updateNotionPageFn: async ({ pageId, properties }) => {
            const p = pages.get(pageId);
            const nextTs = `2026-12-09T01:00:${tick++}.000Z`;
            if (p) {
              pages.set(pageId, {
                ...p,
                last_edited_time: nextTs,
                properties: { ...p.properties, ...properties },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });
    assert.equal(dec9Publish.ok, true);
    assert.equal(dec9Publish.status, 'published');
    assert.equal(dec9Publish.scheduledDate, '2026-12-09');
    assert.equal(dec9Publish.editorialAction, 'publish_ready_manuscript');
    assert.equal(dec9Publish.article?.notionPageId, cindyRecoveryPage.id);
    assert.equal(dec9Publish.article?.author, 'Cindy');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('45. Recovery refuses to overwrite newer human revisions via pre-check and concurrent modification guard', async () => {
  const pageNewerHumanEdit = makeNotionPage({
    id: PRIORITY_INFRA_RECOVERY_PAGE_IDS[1],
    title: 'Kesalahan Umum MPASI — Sudah Direvisi Manual Cindy',
    slug: 'kesalahan-umum-mpasi-revisi-cindy',
    editorialStatus: 'Pending Editorial Review',
    contentSource: 'Human + AI Edited',
    author: 'Cindy',
    lastEditedTime: '2026-12-08T04:30:00.000Z', // Strictly newer than Dec 8 01:03 AI failure log!
  });
  (pageNewerHumanEdit.properties as any)['Review Notes'] = {
    rich_text: [{ plain_text: 'Invalid IP address: undefined' }],
  };

  const preCheck = assessManuscriptInfraRecoveryEligibility(
    parseNotionPageToManuscript(pageNewerHumanEdit, makeHealthyBlocks(true)),
    [
      {
        id: 'log-older-ai-fail',
        timestampIso: '2026-12-08T01:03:00.000Z',
        dateWIB: '2026-12-08',
        timeWIB: '08.03.00',
        status: 'pending_editorial_review',
        manuscriptPageId: pageNewerHumanEdit.id,
        notionPageId: pageNewerHumanEdit.id,
        attempts: 1,
        error: 'Invalid IP address: undefined',
        message: 'Failed earlier',
      },
    ],
    Date.parse('2026-12-08T05:00:00.000Z')
  );
  assert.equal(preCheck.eligible, false);
  assert.equal(preCheck.reason, 'newer_human_revision_detected');

  // Mid-recovery concurrent edit conflict guard: when human edits page after recovery begins, updateNotionManuscriptPage refuses to overwrite
  let livePage = {
    ...pageNewerHumanEdit,
    last_edited_time: '2026-12-08T01:03:00.000Z',
  };
  const ms = parseNotionPageToManuscript(livePage, makeHealthyBlocks(true));
  const snapshotRes = await preserveOriginalManuscript(ms, { dryRun: true });

  // Human saves a manual edit in Notion right before final write
  livePage = {
    ...livePage,
    last_edited_time: '2026-12-08T04:45:00.000Z',
    properties: {
      ...livePage.properties,
      'Editorial Status': { select: { name: 'Draft - Manual Input' } },
    },
  };
  let patchCalled = false;
  const guardedWrite = await updateNotionManuscriptPage({
    manuscript: ms,
    editorialStatus: 'Published',
    legacyStatus: 'Published',
    expectedLastEditedTime: '2026-12-08T01:03:00.000Z',
    expectedCurrentEditorialStatuses: ['Editing in Progress', 'Pending Editorial Review'],
    preserveSnapshot: snapshotRes.snapshot,
    _testHooks: {
      fetchNotionPageFn: async () => livePage,
      updateNotionPageFn: async () => {
        patchCalled = true;
        return { ok: true, status: 200 };
      },
    },
  });
  assert.equal(guardedWrite.ok, false);
  assert.equal(guardedWrite.conflictDetected, true);
  assert.equal(patchCalled, false, 'Must NEVER patch Notion when newer human edit is detected');
});

test('46. Read-only reference verifier diagnostic checks DNS lookup callback contract, SSRF guards, and WHO/IDAI verification with zero mutations', async () => {
  const verifiedHttps = createMockHttpsRequestFactory({
    simulateAutoSelectFamilyAllTrue: true,
    responder: (url) => ({
      statusCode: 200,
      body: url.hostname.includes('idai.or.id')
        ? '<html><head><title>IDAI MPASI</title></head><body><p>Panduan resmi IDAI tentang pemberian makanan pendamping ASI (MPASI) protein hewani dan zat besi untuk bayi.</p></body></html>'
        : '<html><head><title>WHO Infant Feeding</title></head><body><p>World Health Organization guidelines on complementary feeding, protein hewani, and iron intake in infants.</p></body></html>',
    }),
  });

  const diag = await runReadOnlyReferenceVerifierDiagnostic({
    _testHooks: {
      dnsLookupFn: async () => ['104.18.12.34'],
      httpsRequestFn: verifiedHttps.httpsRequestFn,
      sleepFn: async () => undefined,
    },
  });

  assert.equal(diag.readOnly, true);
  assert.equal(diag.mutatedAnyRecord, false);
  assert.equal(diag.dnsLookupContract.allTrueValid, true);
  assert.equal(diag.dnsLookupContract.allFalseValid, true);
  assert.equal(diag.ssrfGuardActive, true);
  assert.equal(diag.verifierSummary.verifiedCount, 2);
  assert.equal(diag.verifierSummary.hasInfrastructureError, false);
  assert.equal(diag.healthy, true);
});




