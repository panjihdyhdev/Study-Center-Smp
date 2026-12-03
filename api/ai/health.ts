interface VercelReq {
  method?: string;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(_req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(410).json({
    ok: false,
    closed: true,
    errorCode: 'SITE_CLOSED',
    errorMessage: 'Situs ini sudah ditutup permanen dan tidak dilanjutkan.',
  });
}
