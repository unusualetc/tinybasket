import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import {
  EDITORIAL_STATUS_VALUES,
  PRIVATE_EDITORIAL_STATUSES,
} from '../src/lib/articlesData.ts';
import { getNotionCredentials } from '../server/editorial/persistenceStore.ts';

export interface AdditivePropertySpec {
  name: string;
  schema: Record<string, any>;
  description: string;
}

export const PHASE2_NOTION_PROPERTIES: readonly AdditivePropertySpec[] = [
  {
    name: 'Editorial Status',
    description: 'Status alur kerja editorial hybrid 9-tahap (aman & privat sebelum Published)',
    schema: {
      select: {
        options: EDITORIAL_STATUS_VALUES.map((name) => ({ name })),
      },
    },
  },
  {
    name: 'Content Source',
    description: 'Identitas sumber konten: AI Generated, Human Written, atau Human + AI Edited',
    schema: {
      select: {
        options: [
          { name: 'AI Generated', color: 'blue' },
          { name: 'Human Written', color: 'green' },
          { name: 'Human + AI Edited', color: 'purple' },
        ],
      },
    },
  },
  {
    name: 'Original Title',
    description: 'Judul asli naskah penulis manusia sebelum disunting AI (immutable)',
    schema: { rich_text: {} },
  },
  {
    name: 'Original Content',
    description: 'Cuplikan isi asli naskah penulis manusia sebelum disunting AI (immutable)',
    schema: { rich_text: {} },
  },
  {
    name: 'AI Edit Summary',
    description: 'Ringkasan perbaikan tata bahasa, ejaan, struktur, dan SEO oleh editor AI',
    schema: { rich_text: {} },
  },
  {
    name: 'QC Status',
    description: 'Hasil Quality Control otomatis: Passed, Failed, atau Needs Review',
    schema: {
      select: {
        options: [
          { name: 'Passed', color: 'green' },
          { name: 'Needs Review', color: 'yellow' },
          { name: 'Failed', color: 'red' },
        ],
      },
    },
  },
  {
    name: 'QC Notes',
    description: 'Catatan Quality Control & metadata jadwal edisi',
    schema: { rich_text: {} },
  },
  {
    name: 'Medical Risk Level',
    description: 'Tingkat risiko klaim nutrisi/medis anak: Low, Medium, atau High',
    schema: {
      select: {
        options: [
          { name: 'Low', color: 'green' },
          { name: 'Medium', color: 'yellow' },
          { name: 'High', color: 'red' },
        ],
      },
    },
  },
  {
    name: 'Review Notes',
    description: 'Catatan alasan penahanan (Medical Hold / QC Failed / Editorial Review)',
    schema: { rich_text: {} },
  },
  {
    name: 'Target Publish Date',
    description: 'Preferensi tanggal tayang opsional untuk naskah tim (kosongkan agar ikut antrean otomatis)',
    schema: { date: {} },
  },
  {
    name: 'Scheduled Date',
    description: 'Slot tanggal edisi harian resmi (YYYY-MM-DD WIB)',
    schema: { date: {} },
  },
  {
    name: 'SEO Title',
    description: 'Meta title halaman artikel (< 72 karakter)',
    schema: { rich_text: {} },
  },
  {
    name: 'SEO Description',
    description: 'Meta description SEO (100-165 karakter)',
    schema: { rich_text: {} },
  },
  {
    name: 'Focus Keyword',
    description: 'Kata kunci utama artikel',
    schema: { rich_text: {} },
  },
  {
    name: 'Alt Text',
    description: 'Deskripsi alt text aksesibilitas & SEO gambar sampul',
    schema: { rich_text: {} },
  },
  {
    name: 'Author',
    description: 'Nama penulis artikel (dipertahankan penuh untuk kontributor manusia)',
    schema: { rich_text: {} },
  },
  {
    name: 'Cover Image',
    description: 'URL HTTPS gambar sampul permanen (bukan signed URL Notion sementara)',
    schema: { url: {} },
  },
] as const;

export interface SchemaMigrationPlan {
  existingPropertyNames: string[];
  propertiesToAdd: Record<string, Record<string, any>>;
  alreadyPresentProperties: string[];
  missingEditorialStatusOptions: string[];
}

/**
 * Computes a strictly additive Notion schema migration plan:
 * - Never deletes or renames existing properties.
 * - Never changes existing property types.
 * - Adds only missing Phase 2 properties (or missing Editorial Status select options when select already exists).
 */
export function buildSchemaMigrationPlan(
  existingSchemaProps: Record<string, any>
): SchemaMigrationPlan {
  const existingPropertyNames = Object.keys(existingSchemaProps || {});
  const propertiesToAdd: Record<string, Record<string, any>> = {};
  const alreadyPresentProperties: string[] = [];
  const missingEditorialStatusOptions: string[] = [];

  for (const spec of PHASE2_NOTION_PROPERTIES) {
    const existing = existingSchemaProps?.[spec.name];
    if (!existing) {
      propertiesToAdd[spec.name] = spec.schema;
    } else {
      alreadyPresentProperties.push(spec.name);
      if (spec.name === 'Editorial Status' && existing.type === 'select') {
        const currentOpts = new Set(
          (existing.select?.options || []).map((o: { name?: string }) =>
            (o.name || '').trim().toLowerCase()
          )
        );
        const missing = EDITORIAL_STATUS_VALUES.filter(
          (opt) => !currentOpts.has(opt.toLowerCase())
        );
        if (missing.length > 0) {
          missingEditorialStatusOptions.push(...missing);
          propertiesToAdd['Editorial Status'] = {
            select: {
              options: [
                ...(existing.select?.options || []).map((o: { name: string }) => ({ name: o.name })),
                ...missing.map((name) => ({ name })),
              ],
            },
          };
        }
      }
    }
  }

  return {
    existingPropertyNames,
    propertiesToAdd,
    alreadyPresentProperties,
    missingEditorialStatusOptions,
  };
}

export function evaluateBackfillCandidate(params: {
  page: Record<string, any>;
  schemaProps: Record<string, any>;
  backfillPublished?: boolean;
  allowlistedPageIds?: ReadonlySet<string>;
}): {
  eligible: boolean;
  reason?: string;
  updateProps?: Record<string, any>;
} {
  const { page, schemaProps, backfillPublished, allowlistedPageIds } = params;
  const props = page.properties || {};
  const legacyStatus = (
    props['Status']?.select?.name ||
    props['Status']?.status?.name ||
    ''
  )
    .trim()
    .toLowerCase();
  const edStatus = (
    props['Editorial Status']?.select?.name ||
    props['Editorial Status']?.status?.name ||
    ''
  ).trim();
  const edLower = edStatus.toLowerCase();
  const sourceVal = (props['Content Source']?.select?.name || '').trim();

  if (PRIVATE_EDITORIAL_STATUSES.has(edLower)) {
    return {
      eligible: false,
      reason: `Ditolak: halaman memiliki Editorial Status privat "${edStatus}" sehingga tidak boleh di-backfill ke Published.`,
    };
  }

  const isAllowlisted = Boolean(allowlistedPageIds?.has(page.id));
  const isAlreadyLegacyPublished = legacyStatus === 'published' || legacyStatus === 'done';

  if (!isAlreadyLegacyPublished && !isAllowlisted) {
    return { eligible: false };
  }

  if (isAllowlisted && (legacyStatus === 'draft' || legacyStatus === 'not started' || legacyStatus === 'in progress')) {
    return {
      eligible: false,
      reason: `Ditolak: halaman allowlist "${page.id}" berstatus legacy "${legacyStatus}" (bukan empty Status / Published).`,
    };
  }

  const updateProps: Record<string, any> = {};
  if (isAllowlisted && !legacyStatus) {
    if (schemaProps['Status']?.type === 'status') {
      const opts: string[] = schemaProps['Status']?.status?.options?.map((o: any) => o.name) || [];
      const pubName = opts.find((o) => ['published', 'done'].includes(o.toLowerCase())) || 'Done';
      updateProps['Status'] = { status: { name: pubName } };
    } else {
      updateProps['Status'] = { select: { name: 'Published' } };
    }
  }

  if ((isAlreadyLegacyPublished && backfillPublished) || isAllowlisted) {
    if (!edStatus) {
      updateProps['Editorial Status'] = { select: { name: 'Published' } };
    }
    if (!sourceVal) {
      updateProps['Content Source'] = { select: { name: 'AI Generated' } };
    }
  }

  if (Object.keys(updateProps).length === 0) {
    return { eligible: false };
  }

  return { eligible: true, updateProps };
}

export async function runNotionEditorialSchemaMigration(options?: {
  apply?: boolean;
  backfillPublished?: boolean;
  backfillPageIds?: string[];
}): Promise<{
  ok: boolean;
  mode: 'dry-run' | 'apply';
  notionConfigured: boolean;
  plan?: SchemaMigrationPlan;
  appliedSchemaUpdate?: boolean;
  backfilledPublishedCount?: number;
  skippedBackfillWarnings?: string[];
  message: string;
  error?: string;
}> {
  const apply = Boolean(options?.apply);
  const backfillPublished = Boolean(options?.backfillPublished);
  const allowlistSet = new Set(
    (options?.backfillPageIds || []).map((id) => id.trim()).filter(Boolean)
  );
  const notion = getNotionCredentials();

  if (!notion.configured) {
    return {
      ok: false,
      mode: apply ? 'apply' : 'dry-run',
      notionConfigured: false,
      message: 'NOTION_API_KEY & NOTION_DATABASE_ID belum dikonfigurasi.',
      error: 'Missing Notion credentials',
    };
  }

  const dbRes = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}`, {
    headers: {
      Authorization: `Bearer ${notion.apiKey}`,
      'Notion-Version': '2022-06-28',
    },
  });

  if (!dbRes.ok) {
    const txt = await dbRes.text();
    return {
      ok: false,
      mode: apply ? 'apply' : 'dry-run',
      notionConfigured: true,
      message: `Gagal membaca skema database Notion (${dbRes.status}).`,
      error: txt.slice(0, 200),
    };
  }

  const dbData = (await dbRes.json()) as { properties?: Record<string, any> };
  const schemaProps = dbData.properties || {};
  const plan = buildSchemaMigrationPlan(schemaProps);

  if (!apply) {
    return {
      ok: true,
      mode: 'dry-run',
      notionConfigured: true,
      plan,
      appliedSchemaUpdate: false,
      backfilledPublishedCount: 0,
      message:
        Object.keys(plan.propertiesToAdd).length === 0
          ? `[Dry Run] Seluruh properti skema editorial Phase 2 sudah tersedia di Notion.${
              allowlistSet.size > 0
                ? ` ${allowlistSet.size} pageId allowlist menunggu konfirmasi --apply.`
                : ''
            }`
          : `[Dry Run] ${Object.keys(plan.propertiesToAdd).length} properti aditif siap ditambahkan: ${Object.keys(
              plan.propertiesToAdd
            ).join(', ')}. Jalankan dengan --apply untuk menerapkan.`,
    };
  }

  let appliedSchemaUpdate = false;
  if (Object.keys(plan.propertiesToAdd).length > 0) {
    const patchRes = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ properties: plan.propertiesToAdd }),
    });
    if (!patchRes.ok) {
      const txt = await patchRes.text();
      return {
        ok: false,
        mode: 'apply',
        notionConfigured: true,
        plan,
        appliedSchemaUpdate: false,
        message: `Gagal memperbarui skema Notion (${patchRes.status}).`,
        error: txt.slice(0, 250),
      };
    }
    appliedSchemaUpdate = true;
  }

  let backfilledPublishedCount = 0;
  const skippedBackfillWarnings: string[] = [];

  if (backfillPublished || allowlistSet.size > 0) {
    const pages: Array<Record<string, any>> = [];
    let cursor: string | undefined;
    do {
      const qRes = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          page_size: 100,
          ...(cursor ? { start_cursor: cursor } : {}),
        }),
      });
      if (!qRes.ok) break;
      const qData = (await qRes.json()) as {
        results?: Array<Record<string, any>>;
        has_more?: boolean;
        next_cursor?: string | null;
      };
      if (Array.isArray(qData.results)) pages.push(...qData.results);
      cursor = qData.has_more && qData.next_cursor ? qData.next_cursor : undefined;
    } while (cursor);

    for (const page of pages) {
      const decision = evaluateBackfillCandidate({
        page,
        schemaProps,
        backfillPublished,
        allowlistedPageIds: allowlistSet,
      });
      if (decision.reason) {
        skippedBackfillWarnings.push(`${page.id}: ${decision.reason}`);
      }
      if (decision.eligible && decision.updateProps) {
        const updRes = await fetch(`https://api.notion.com/v1/pages/${page.id}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${notion.apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ properties: decision.updateProps }),
        });
        if (updRes.ok) backfilledPublishedCount++;
      }
    }
  }

  return {
    ok: true,
    mode: 'apply',
    notionConfigured: true,
    plan,
    appliedSchemaUpdate,
    backfilledPublishedCount,
    ...(skippedBackfillWarnings.length > 0 ? { skippedBackfillWarnings } : {}),
    message: `Migrasi skema aditif Notion selesai (properti ditambah: ${Object.keys(
      plan.propertiesToAdd
    ).length}, baris Published di-backfill: ${backfilledPublishedCount}).`,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argv = process.argv.slice(2);
  const args = new Set(argv);
  const apply = args.has('--apply');
  const backfillPublished = args.has('--backfill-published');
  const allowlistArg = argv.find((a) => a.startsWith('--backfill-page-ids='));
  const backfillPageIds = allowlistArg
    ? allowlistArg
        .slice('--backfill-page-ids='.length)
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    : undefined;

  runNotionEditorialSchemaMigration({ apply, backfillPublished, backfillPageIds })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok && res.notionConfigured) process.exit(1);
    })
    .catch((err) => {
      console.error('[MigrateNotionEditorialSchema] Error:', err);
      process.exit(1);
    });
}
