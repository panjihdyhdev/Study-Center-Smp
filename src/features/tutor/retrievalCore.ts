import type {
  ContentSourceKind,
  StructuredPaiContent,
  Subject,
  TutorLocalSource,
} from '../../types/study.ts';

export interface ContentChunk {
  chunkId: string;
  subjectId: string;
  subjectName: string;
  groupId: string;
  groupTitle: string;
  sectionTitle: string;
  sourceFile: string;
  sourceKind: ContentSourceKind;
  text: string;
}

export interface RawBolaModelsJson {
  scopeNote?: string;
  models: {
    id: string;
    name: string;
    status: string;
    description: string;
    formulas: Record<string, string | undefined>;
    caution?: string;
  }[];
}

const STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'adalah', 'ialah',
  'merupakan', 'itu', 'ini', 'apa', 'bagaimana', 'mengapa', 'kenapa', 'kapan',
  'siapa', 'berapa', 'jelaskan', 'menjelaskan', 'sebutkan', 'hitung', 'menghitung',
  'tentukan', 'menentukan', 'cari', 'mencari', 'memahami', 'memberi', 'memberikan',
  'mengetahui', 'ketahui', 'diketahui', 'ditanya', 'jawab', 'jawaban', 'tolong',
  'dong', 'saya', 'aku', 'kamu', 'kita', 'atau', 'jika', 'bila', 'kalau', 'oleh',
  'antara', 'tentang', 'mengenai', 'dalam', 'atas', 'sebagai', 'suatu', 'buah',
  'nya', 'saja', 'hanya', 'agar', 'supaya', 'apakah', 'bisakah', 'cara', 'maksud',
  'pengertian', 'arti', 'bedanya', 'bedakan', 'perbedaan', 'rumus', 'contoh',
  'contohnya', 'misalnya', 'soal', 'menurut', 'materi', 'website', 'sumber', 'web',
  'resmi', 'studi', 'study', 'center', 'bandungkan', 'bandingkan', 'sederhana',
  'tersebut', 'secara', 'yaitu', 'yakni', 'dapat', 'bisa', 'harus', 'akan',
  'sudah', 'telah', 'belum', 'masih', 'juga', 'serta', 'ketika', 'karena',
  'sebab', 'sehingga', 'menggunakan', 'memakai', 'pakai', 'memiliki', 'mempunyai',
  'terjadi', 'selain', 'macam', 'jenis', 'sifat', 'ciri', 'uraikan', 'hubungan',
  'perhatikan', 'halo', 'hai', 'hi', 'hello', 'selamat', 'makasih', 'thanks',
  'al', 'qs', 'ayat', 'surah', 'surat', 'hadis', 'bab', 'topik', 'kandungan',
  'pesan', 'utama', 'kelas', 'smp', 'mts', 'semester', 'pai', 'mtk', 'matematika',
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  mtk: ['matematika'],
  pai: ['agama', 'islam'],
  pelukis: ['kerucut', 'selimut'],
  kiamat: ['hari', 'akhir', 'sugra', 'kubra'],
  sugra: ['kiamat', 'kecil'],
  kubra: ['kiamat', 'besar'],
  akikah: ['kambing', 'kelahiran'],
  kurban: ['idul', 'adha', 'tasyrik'],
  usmani: ['utsmani', 'fatih', 'qanuni', 'konstantinopel'],
  utsmani: ['usmani', 'daulah'],
  tabayyun: ['klarifikasi', 'berita', 'hujurat'],
  hujurat: ['taaruf', 'tabayyun', 'takwa'],
  berongga: ['kulit', 'rongga', 'bola'],
  setengah: ['belahan', 'bola'],
  pejal: ['utuh', 'padat', 'bola'],
  translasi: ['geser', 'pergeseran', 'bayangan', 'vektor'],
  waqaf: ['tajwid', 'berhenti', 'bacaan'],
  saktah: ['waqaf', 'napas'],
};

const GREETING_PATTERNS = [
  /^(halo+|hai+|hi+|hello+|p+|tes+|test+|assalamualaikum|assalamu'?alaikum)\b/i,
  /^(selamat\s+(pagi|siang|sore|malam)|terima\s*kasih|makasih+|thanks?|oke+|siap|baik)\b/i,
];

const GREETING_ONLY_TOKENS = new Set([
  'halo', 'hai', 'hi', 'hello', 'selamat', 'pagi', 'siang', 'sore', 'malam',
  'terima', 'kasih', 'makasih', 'thanks', 'thank', 'oke', 'siap', 'baik',
  'tes', 'test', 'assalamualaikum', 'assalammualaikum',
]);

export function isGreetingOrTrivialQuery(query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;
  if (trimmed.length <= 32 && GREETING_PATTERNS.some((re) => re.test(trimmed))) {
    const tokens = tokenizeQuery(trimmed);
    const hasTopicSignal = tokens.some((t) => !GREETING_ONLY_TOKENS.has(t));
    return !hasTopicSignal;
  }
  return false;
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    // Normalize common LaTeX tokens before stripping punctuation
    .replace(/\\ell\b/g, ' ℓ ')
    .replace(/\\pi\b/g, ' π ')
    .replace(/\\sqrt(\[3\])?/g, ' akar ')
    .replace(/\\frac\b/g, ' ')
    .replace(/\\text\b/g, ' ')
    .replace(/\\times\b/g, ' × ')
    .replace(/[’'`´‘]/g, '')
    .replace(/\$/g, ' ')
    .replace(/[_\\{}]/g, ' ')
    .replace(/[^a-z0-9πℓ²³√.,+\-×÷/\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeQuery(query: string): string[] {
  const norm = normalizeSearchText(query);
  const rawParts = norm
    .split(/[\s,.;:!?()[\]]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const rawTokens: string[] = [];
  for (const part of rawParts) {
    if (part.length >= 2 && !STOPWORDS.has(part)) {
      rawTokens.push(part);
    }
    if (part.includes('-')) {
      for (const sub of part.split('-')) {
        const cleanSub = sub.trim();
        if (cleanSub.length >= 2 && !STOPWORDS.has(cleanSub)) {
          rawTokens.push(cleanSub);
        }
      }
    }
  }

  const expanded = new Set<string>(rawTokens);
  for (const tok of rawTokens) {
    const syns = QUERY_SYNONYMS[tok];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function serializeStructuredPai(content: StructuredPaiContent): string {
  const parts = [
    `Ringkasan: ${content.summary}`,
    `Materi inti:\n- ${content.keyPoints.join('\n- ')}`,
    content.versesAndHadith.length > 0
      ? `Ayat dan hadis:\n${content.versesAndHadith
          .map((v) => `- ${v.reference}: ${v.coreMessage}`)
          .join('\n')}`
      : '',
    content.terms.length > 0
      ? `Istilah penting:\n${content.terms
          .map((t) => `- ${t.term}: ${t.meaning}`)
          .join('\n')}`
      : '',
    content.examFocus.length > 0
      ? `Fokus belajar:\n- ${content.examFocus.join('\n- ')}`
      : '',
    content.bookPages ? `Halaman buku acuan: ${content.bookPages}` : '',
  ].filter(Boolean);
  return parts.join('\n\n');
}

/**
 * Builds one shared, domain-agnostic searchable chunk index directly from ALL registered
 * Study Center subjects, plus any supplementary files. Never reads active exam keys.
 */
export function buildChunksFromSubjects(
  subjects: readonly Subject[],
  supplementaryChunks: readonly ContentChunk[] = []
): ContentChunk[] {
  const chunks: ContentChunk[] = [];

  for (const subject of subjects) {
    const groupById = new Map(subject.groups.map((g) => [g.id, g]));

    for (const sec of subject.sections) {
      const grp = groupById.get(sec.groupId);
      const groupTitle = grp?.title ?? sec.title;
      const text =
        sec.contentType === 'markdown'
          ? String(sec.content).trim()
          : serializeStructuredPai(sec.content as StructuredPaiContent);

      if (!text) continue;

      chunks.push({
        chunkId: sec.id,
        subjectId: subject.id,
        subjectName: subject.shortName || subject.name,
        groupId: sec.groupId,
        groupTitle,
        sectionTitle: sec.title,
        sourceFile: subject.sourceBasis || subject.id,
        sourceKind: 'core-material',
        text,
      });
    }

    if (subject.scopeNotes.length > 0) {
      chunks.push({
        chunkId: `${subject.id}-scope`,
        subjectId: subject.id,
        subjectName: subject.shortName || subject.name,
        groupId: subject.groups[0]?.id ?? 'scope',
        groupTitle: `Cakupan ${subject.shortName || subject.name}`,
        sectionTitle: `Catatan Cakupan ${subject.shortName || subject.name}`,
        sourceFile: subject.sourceBasis || subject.id,
        sourceKind: 'teacher-scope',
        text: subject.scopeNotes.map((n) => `${n.label}: ${n.text}`).join('\n'),
      });
    }
  }

  for (const extra of supplementaryChunks) {
    chunks.push(extra);
  }

  return chunks;
}

export function buildSupplementaryChunks(params: {
  mtkStrategyText?: string;
  bolaRawJson?: RawBolaModelsJson | null;
}): ContentChunk[] {
  const extras: ContentChunk[] = [];

  if (params.mtkStrategyText?.trim()) {
    extras.push({
      chunkId: 'mtk-strategy',
      subjectId: 'matematika',
      subjectName: 'Matematika',
      groupId: 'solid_elements',
      groupTitle: 'Strategi Mengerjakan Soal',
      sectionTitle: 'Strategi mengerjakan soal Matematika',
      sourceFile: 'Paket_Belajar_MTK_Kelas_9_UAS_Semester_1.md',
      sourceKind: 'supplementary',
      text: params.mtkStrategyText.trim(),
    });
  }

  if (params.bolaRawJson && Array.isArray(params.bolaRawJson.models)) {
    const modelLines = params.bolaRawJson.models.map((m) => {
      const formulasStr = Object.entries(m.formulas)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ');
      return `${m.name} (${m.status}): ${m.description} Rumus: ${formulasStr}.${m.caution ? ` Catatan: ${m.caution}` : ''}`;
    });

    extras.push({
      chunkId: 'mtk-sphere-models',
      subjectId: 'matematika',
      subjectName: 'Matematika',
      groupId: 'sphere',
      groupTitle: 'Bola',
      sectionTitle: 'Perbandingan Tiga Model Bola (Materi Tambahan)',
      sourceFile: 'Rumus_Tiga_Model_Bola_Kelas_9.json',
      sourceKind: 'supplementary',
      text: `${params.bolaRawJson.scopeNote ?? ''}\n${modelLines.join('\n')}`.trim(),
    });
  }

  return extras;
}

function escapeRegexLiteral(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasTokenMatch(haystack: string, token: string): boolean {
  if (/^[a-z0-9-]+$/i.test(token)) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegexLiteral(token)}(?:$|[^a-z0-9])`);
    return re.test(haystack);
  }
  return haystack.includes(token);
}

/**
 * Retrieves relevant passages across ALL registered subjects.
 * Active subjectId/groupId are treated as gentle ranking boosts (never exclusion filters)
 * so cross-subject questions find the right material even if the user starts from another subject.
 */
export function retrieveRelevantChunks(
  chunks: readonly ContentChunk[],
  query: string,
  options: {
    subjectId?: string;
    groupId?: string;
    limit?: number;
  } = {}
): TutorLocalSource[] {
  const tokens = tokenizeQuery(query);
  const normQuery = normalizeSearchText(query);
  const limit = options.limit ?? 5;

  if (tokens.length === 0 && !options.groupId) {
    return [];
  }

  const scored: { chunk: ContentChunk; score: number }[] = [];

  for (const chunk of chunks) {
    const normTopicTitle = normalizeSearchText(
      `${chunk.groupTitle} ${chunk.sectionTitle}`
    );
    const normSubject = normalizeSearchText(chunk.subjectName);
    const normBody = normalizeSearchText(chunk.text);

    let score = 0;

    // Exact phrase boost
    if (normQuery.length >= 4 && normBody.includes(normQuery)) {
      score += 18;
    }
    if (normQuery.length >= 4 && normTopicTitle.includes(normQuery)) {
      score += 22;
    }

    // Boundary-aware token match scoring across topic title & body
    let titleHits = 0;
    let bodyHits = 0;
    let semanticHits = 0;
    for (const tok of tokens) {
      const isPlainNumber = /^\d+$/.test(tok);
      if (hasTokenMatch(normTopicTitle, tok)) {
        score += isPlainNumber ? 3 : 9;
        titleHits++;
        if (!isPlainNumber) semanticHits++;
      } else if (hasTokenMatch(normBody, tok)) {
        score += isPlainNumber ? 1 : 3;
        bodyHits++;
        if (!isPlainNumber) semanticHits++;
      } else if (hasTokenMatch(normSubject, tok)) {
        score += 1;
      }
    }

    const totalHits = titleHits + bodyHits;

    // Require genuine non-numeric keyword overlap before applying active-subject/group boost
    if (semanticHits > 0) {
      if (options.subjectId && chunk.subjectId === options.subjectId) {
        score += 2;
      }
      if (options.groupId && chunk.groupId === options.groupId) {
        score += 5;
      }
    } else if (options.groupId && chunk.groupId === options.groupId && tokens.length <= 2) {
      // Short context-dependent prompt like "jelaskan lagi" while on a specific section
      score += 4;
    }

    // Penalize scope-note-only chunks slightly compared to core material when scores tie
    if (chunk.sourceKind === 'teacher-scope' && totalHits < 2) {
      score -= 2;
    }

    if (score >= 4) {
      scored.push({ chunk, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return [];
  }

  const topScore = scored[0].score;
  const minRelativeScore = topScore >= 9 ? Math.max(6, Math.floor(topScore * 0.55)) : 4;
  const filtered = scored.filter((item) => item.score >= minRelativeScore);

  return filtered.slice(0, limit).map(({ chunk }) => ({
    chunkId: chunk.chunkId,
    subjectId: chunk.subjectId,
    subjectName: chunk.subjectName,
    groupId: chunk.groupId,
    groupTitle: chunk.groupTitle,
    sectionTitle: chunk.sectionTitle,
    sourceKind: chunk.sourceKind,
    snippet: chunk.text.slice(0, 260).replace(/\s+/g, ' ').trim(),
  }));
}

export function getChunkTextsForIds(
  chunks: readonly ContentChunk[],
  sources: readonly TutorLocalSource[]
): { source: TutorLocalSource; fullText: string }[] {
  const byId = new Map(chunks.map((c) => [c.chunkId, c]));
  const result: { source: TutorLocalSource; fullText: string }[] = [];
  for (const src of sources) {
    const found = byId.get(src.chunkId);
    if (found) {
      result.push({ source: src, fullText: found.text });
    }
  }
  return result;
}

export function getSuggestedQuestions(subjectId?: string, groupId?: string): string[] {
  if (subjectId === 'matematika') {
    switch (groupId) {
      case 'solid_elements':
        return [
          'Apa perbedaan sisi, rusuk, dan titik sudut pada prisma dan limas?',
          'Berapa banyak sisi dan titik sudut pada limas segiempat?',
        ];
      case 'cube':
        return [
          'Bagaimana cara mencari panjang rusuk kubus jika volumenya diketahui?',
          'Apa bedanya rumus volume dan luas permukaan kubus?',
        ];
      case 'cuboid':
        return [
          'Bagaimana langkah menghitung luas permukaan balok jika p, l, t diketahui?',
          'Bagaimana cara mencari tinggi balok jika volume, panjang, dan lebar sudah diketahui?',
        ];
      case 'pyramid':
        return [
          'Apa beda tinggi tegak limas dengan tinggi segitiga pada sisi tegaknya?',
          'Bagaimana menghitung volume limas beralas persegi?',
        ];
      case 'prism':
        return [
          'Apa rumus luas permukaan prisma tegak segitiga?',
          'Bagaimana cara mencari tinggi prisma jika volume dan luas alas diketahui?',
        ];
      case 'circle':
        return [
          'Kapan sebaiknya memakai π = 22/7 dan kapan π = 3,14?',
          'Jika diameter lingkaran 14 cm, berapa keliling dan luasnya?',
        ];
      case 'cylinder':
        return [
          'Apa perbedaan luas selimut tabung dan luas permukaan tabung tertutup?',
          'Hitung volume tabung jika r = 7 cm dan t = 10 cm.',
        ];
      case 'cone':
        return [
          'Jelaskan cara mencari garis pelukis ℓ pada kerucut.',
          'Apa rumus luas permukaan kerucut tertutup dengan ℓ?',
        ];
      case 'translation':
        return [
          'Apa itu translasi dan bagaimana menentukan bayangan titik?',
          'Bagaimana cara mencari vektor translasi dari titik awal dan bayangannya?',
        ];
      case 'sphere':
        return [
          'Apa perbedaan luas permukaan dan volume bola pejal?',
          'Apa rumus volume bola berongga? Bedakan jari-jari luar dan jari-jari dalam.',
        ];
      default:
        return [
          'Jelaskan cara mencari garis pelukis ℓ pada kerucut.',
          'Apa perbedaan rumus bola utuh, bola berongga, dan setengah bola?',
          'Apa itu translasi dan bagaimana menentukan bayangan titik?',
        ];
    }
  }

  if (subjectId === 'pai') {
    switch (groupId) {
      case 'bab-1':
        return [
          'Apa pesan utama Q.S. al-Mujadilah ayat 11 tentang semangat mencari ilmu?',
          'Mengapa menuntut ilmu harus disertai adab dan amal?',
        ];
      case 'bab-2':
        return [
          'Apa perbedaan kiamat sugra dan kiamat kubra menurut materi PAI?',
          'Urutkan tahapan peristiwa setelah hari kiamat seperti yaumul ba‘ats dan yaumul hisab.',
        ];
      case 'bab-3':
        return [
          'Apa kandungan Q.S. al-Hujurat ayat 13 menurut materi PAI di website?',
          'Jelaskan tabayyun dengan contoh sederhana.',
        ];
      case 'bab-4':
        return [
          'Apa perbedaan utama antara akikah dan kurban menurut buku PAI Kelas IX?',
          'Siapa saja yang berhak menerima daging kurban dan kapan waktu penyembelihannya?',
        ];
      case 'bab-5':
        return [
          'Bagaimana awal berdirinya Daulah Usmani dan siapa tokoh pentingnya?',
          'Apa kemajuan peradaban yang dicapai pada masa Sultan Muhammad Al-Fatih dan Sulaiman Al-Qanuni?',
        ];
      default:
        return [
          'Apa kandungan Q.S. al-Hujurat ayat 13 menurut materi PAI di website?',
          'Jelaskan tabayyun dengan contoh sederhana.',
          'Apa perbedaan akikah dan kurban menurut buku PAI Kelas IX?',
        ];
    }
  }

  return [
    'Jelaskan cara mencari garis pelukis ℓ pada kerucut.',
    'Apa perbedaan luas permukaan dan volume bola pejal?',
    'Apa kandungan Q.S. al-Hujurat ayat 13 menurut materi PAI di website?',
    'Jelaskan tabayyun dengan contoh sederhana.',
  ];
}

// Deterministic math helper (zero eval) for common Grade 9 SMP calculations
export function verifyMathCalculation(query: string): string | undefined {
  const norm = normalizeSearchText(query);

  // 1. Translation: titik (x, y) oleh/vektor (a, b)
  const transMatch = query.match(
    /\(\s*(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)\s*\).*?(?:oleh|vektor|translasi|dengan|geser).*?\(\s*(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)\s*\)/i
  );
  if (transMatch) {
    const x = Number(transMatch[1].replace(',', '.'));
    const y = Number(transMatch[2].replace(',', '.'));
    const a = Number(transMatch[3].replace(',', '.'));
    const b = Number(transMatch[4].replace(',', '.'));
    if ([x, y, a, b].every(Number.isFinite)) {
      return `Hasil hitung translasi terverifikasi: (${x} + ${a}, ${y} + ${b}) = (${x + a}, ${y + b}).`;
    }
  }

  const numFrom = (re: RegExp): number | null => {
    const m = query.match(re);
    if (!m) return null;
    const val = Number(m[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  };

  const rOuterDirect =
    numFrom(/\bR\s*(?:=|adalah|sebesar|luar)?\s*(\d+(?:[.,]\d+)?)/) ??
    numFrom(/jari-?jari\s+luar\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/i);
  const rDirect =
    numFrom(/\br\s*(?:=|adalah|sebesar|dalam)?\s*(\d+(?:[.,]\d+)?)/) ??
    numFrom(/jari-?jari\s+(?:dalam\s*)?(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/i);
  const dDirect = numFrom(/\b(?:d|diameter)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/i);
  const r = rDirect ?? (dDirect !== null ? dDirect / 2 : null);
  const t = numFrom(/\b(?:t|tinggi)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/i);
  const s = numFrom(/\b(?:s|rusuk|sisi)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/i);

  const piVal =
    query.includes('3,14') || query.includes('3.14')
      ? 3.14
      : r !== null && r % 7 === 0
      ? 22 / 7
      : 3.14;
  const piLabel = piVal === 22 / 7 ? '22/7' : '3,14';

  // 2. Cube
  if (norm.includes('kubus') && s !== null) {
    const vol = Math.pow(s, 3);
    const area = 6 * s * s;
    return `Hasil hitung kubus terverifikasi (s = ${s}): Volume = s³ = ${vol}; Luas permukaan = 6s² = ${area}.`;
  }

  // 3. Cone slant height ℓ = sqrt(r² + t²)
  if (norm.includes('kerucut') && r !== null && t !== null) {
    const ell = Math.sqrt(r * r + t * t);
    const vol = (1 / 3) * piVal * r * r * t;
    const area = piVal * r * (r + ell);
    return `Hasil hitung kerucut terverifikasi (r = ${r}, t = ${t}, π ≈ ${piLabel}): ℓ = √(${r}² + ${t}²) = ${Number(ell.toFixed(4))}; Volume = ⅓πr²t ≈ ${Number(vol.toFixed(2))}; Luas tertutup = πr(r + ℓ) ≈ ${Number(area.toFixed(2))}.`;
  }

  // 4. Cylinder
  if (norm.includes('tabung') && r !== null && t !== null) {
    const vol = piVal * r * r * t;
    const lateral = 2 * piVal * r * t;
    const totalArea = 2 * piVal * r * (r + t);
    return `Hasil hitung tabung terverifikasi (r = ${r}, t = ${t}, π ≈ ${piLabel}): Volume = πr²t ≈ ${Number(vol.toFixed(2))}; Luas selimut = 2πrt ≈ ${Number(lateral.toFixed(2))}; Luas tertutup = 2πr(r + t) ≈ ${Number(totalArea.toFixed(2))}.`;
  }

  // 5. Sphere models (solid, hollow shell, hemisphere)
  if (norm.includes('bola')) {
    if (norm.includes('berongga') && rOuterDirect !== null && r !== null && rOuterDirect > r) {
      const volShell = (4 / 3) * piVal * (Math.pow(rOuterDirect, 3) - Math.pow(r, 3));
      const outerArea = 4 * piVal * rOuterDirect * rOuterDirect;
      const bothArea = 4 * piVal * (rOuterDirect * rOuterDirect + r * r);
      return `Hasil hitung bola berongga terverifikasi (R = ${rOuterDirect}, r = ${r}, π ≈ ${piLabel}): Volume kulit = (4/3)π(R³ − r³) ≈ ${Number(volShell.toFixed(2))}; Luas luar = 4πR² ≈ ${Number(outerArea.toFixed(2))}; Luas kedua sisi = 4π(R² + r²) ≈ ${Number(bothArea.toFixed(2))}.`;
    }
    if (norm.includes('setengah') && r !== null) {
      const vol = (2 / 3) * piVal * Math.pow(r, 3);
      const curved = 2 * piVal * r * r;
      const closed = 3 * piVal * r * r;
      return `Hasil hitung setengah bola terverifikasi (r = ${r}, π ≈ ${piLabel}): Volume = ⅔πr³ ≈ ${Number(vol.toFixed(2))}; Luas lengkung = 2πr² ≈ ${Number(curved.toFixed(2))}; Luas tertutup = 3πr² ≈ ${Number(closed.toFixed(2))}.`;
    }
    if (!norm.includes('berongga') && r !== null) {
      const vol = (4 / 3) * piVal * Math.pow(r, 3);
      const area = 4 * piVal * r * r;
      return `Hasil hitung bola utuh terverifikasi (r = ${r}, π ≈ ${piLabel}): Luas permukaan = 4πr² ≈ ${Number(area.toFixed(2))}; Volume = (4/3)πr³ ≈ ${Number(vol.toFixed(2))}.`;
    }
  }

  return undefined;
}
