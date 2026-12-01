import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { syncAllPdfsToFileSearchStore } from '../server/pdfBookService.ts';

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.error('GEMINI_API_KEY belum diatur. Sinkronisasi PDF dilewati.');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const targetSubject = process.argv[2]?.trim() || undefined;
  const results = await syncAllPdfsToFileSearchStore(ai, targetSubject);
  console.log(JSON.stringify({ ok: true, results }, null, 2));
}

main().catch((err) => {
  console.error('Gagal sinkronisasi PDF:', err);
  process.exit(1);
});
