import {
  checkAllowedChatOrigin,
  extractClientIp,
  handleTutorChat,
} from '../../server/aiTutorService.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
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
    res.status(405).json({ ok: false, errorCode: 'METHOD_NOT_ALLOWED', errorMessage: 'Method not allowed' });
    return;
  }

  if (!checkAllowedChatOrigin(req.headers)) {
    res.status(403).json({
      ok: false,
      mode: 'hybrid',
      localSources: [],
      webSources: [],
      errorCode: 'FORBIDDEN_ORIGIN',
      errorMessage: 'Origin permintaan tidak diizinkan.',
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

  const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);

  try {
    const result = await handleTutorChat(parsedBody, clientIp);
    res.status(result.status).json(result.body);
  } catch (error) {
    // Keep unexpected deployment/content-loading failures in the API's JSON contract.
    console.error('[AI Tutor] Chat handler failed:', error);
    res.status(503).json({
      ok: false,
      mode: 'hybrid',
      localSources: [],
      webSources: [],
      errorCode: 'SERVICE_UNAVAILABLE',
      errorMessage:
        'Layanan AI Tutor belum siap. Coba beberapa saat lagi.',
    });
  }
}
