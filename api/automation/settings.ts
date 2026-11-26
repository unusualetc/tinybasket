import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import { setAutomationEnabled } from '../../server/editorial/persistenceStore.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'POST' && req.method !== 'PATCH') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const auth = verifyCronOrAdminAuth(req);
  if (!auth.authorized) {
    return res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
  }

  const body = req.body || {};
  if (typeof body.enabled !== 'boolean') {
    return res.status(400).json({
      ok: false,
      error: 'Body wajib menyertakan field boolean "enabled" (true atau false).',
    });
  }

  try {
    const updated = await setAutomationEnabled(body.enabled);
    return res.status(200).json({
      ok: true,
      settings: updated,
      message: updated.enabled
        ? 'Publikasi artikel otomatis harian (08.00 WIB) diaktifkan.'
        : 'Publikasi artikel otomatis harian dinonaktifkan.',
    });
  } catch (err: any) {
    return res.status(400).json({
      ok: false,
      error: err?.message || 'Gagal memperbarui pengaturan otomasi.',
    });
  }
}
