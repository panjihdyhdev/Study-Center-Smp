import {
  getDetailedAiHealthStatus,
  getPublicAiHealthStatus,
  isAuthorizedHealthRequest,
} from '../../server/aiTutorService.ts';

interface VercelReq {
  method?: string;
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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, errorCode: 'METHOD_NOT_ALLOWED', errorMessage: 'Method not allowed' });
    return;
  }

  try {
    if (isAuthorizedHealthRequest(req.headers)) {
      res.status(200).json(await getDetailedAiHealthStatus());
      return;
    }
    res.status(200).json(getPublicAiHealthStatus());
  } catch (error) {
    console.error('[AI Tutor] Health check failed:', error);
    res.status(503).json({
      ok: false,
      aiConfigured: false,
    });
  }
}
