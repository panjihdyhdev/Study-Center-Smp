import { getAiHealthStatus } from '../../server/aiTutorService.ts';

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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, errorMessage: 'Method not allowed' });
    return;
  }
  res.status(200).json(getAiHealthStatus());
}
