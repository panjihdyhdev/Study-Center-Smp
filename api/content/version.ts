import { getContentVersionManifest } from '../../server/aiTutorService.ts';

interface VercelReq {
  method?: string;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, errorCode: 'METHOD_NOT_ALLOWED', errorMessage: 'Method not allowed' });
    return;
  }

  try {
    res.status(200).json({ ok: true, ...getContentVersionManifest() });
  } catch (error) {
    console.error('[Study Center] Content version check failed:', error);
    res.status(503).json({
      ok: false,
      errorCode: 'VERSION_UNAVAILABLE',
      errorMessage: 'Gagal memeriksa versi materi Study Center.',
    });
  }
}
