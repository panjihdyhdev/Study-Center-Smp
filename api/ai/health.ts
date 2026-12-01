import { getDetailedAiHealthStatus } from '../../server/aiTutorService.ts';

interface VercelReq {
  method?: string;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, errorCode: 'METHOD_NOT_ALLOWED', errorMessage: 'Method not allowed' });
    return;
  }

  try {
    res.status(200).json(await getDetailedAiHealthStatus());
  } catch (error) {
    console.error('[AI Tutor] Health check failed:', error);
    res.status(503).json({
      ok: false,
      aiConfigured: false,
      aiReachable: false,
      searchSupported: false,
      fileSearchSupported: false,
      errorCode: 'SERVICE_UNAVAILABLE',
      errorMessage:
        'Backend AI Tutor tidak dapat memuat file materi. Periksa konfigurasi includeFiles pada deployment Vercel.',
    });
  }
}
