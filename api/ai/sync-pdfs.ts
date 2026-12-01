import { handleProtectedPdfSync } from '../../server/aiTutorService.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({
      ok: false,
      errorCode: 'METHOD_NOT_ALLOWED',
      errorMessage: 'Method not allowed',
    });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      parsedBody = null;
    }
  }

  try {
    const result = await handleProtectedPdfSync(req.headers, parsedBody);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PDF Sync] Handler failed:', error);
    res.status(500).json({
      ok: false,
      errorCode: 'SYNC_FAILED',
      errorMessage: 'Gagal menjalankan sinkronisasi PDF ke Gemini File Search Store.',
    });
  }
}
