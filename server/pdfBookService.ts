import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DocumentState, type Document as GeminiDocument, type GoogleGenAI } from '@google/genai';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  normalizeSearchText,
  tokenizeQuery,
} from '../src/features/tutor/retrievalCore.ts';
import type {
  PdfBookStatus,
  PdfBookStatusCode,
  TutorLocalSource,
} from '../src/types/study.ts';

export interface PdfBookSpec {
  subjectId: string;
  subjectName: string;
  defaultTitle: string;
  candidatePaths: string[];
  storeDisplayName: string;
  documentDisplayName: string;
  expectedKeywords: string[];
  printedPageOffset?: number;
}

export interface PdfPageRecord {
  pageNumber: number;
  text: string;
  normText: string;
}

export interface CachedPdfBook {
  spec: PdfBookSpec;
  resolvedRelativePath: string | null;
  signature: string;
  fullSha256: string;
  shortHash: string;
  available: boolean;
  readable: boolean;
  verifiedTitle: string;
  pageCount: number;
  nonEmptyPages: number;
  pages: PdfPageRecord[];
  errorMessage?: string;
}

interface RemoteStoreInspection {
  checkedAtMs: number;
  fileSha256: string;
  storeName?: string;
  activeDocumentsCount: number;
  pendingDocumentsCount: number;
  failedDocumentsCount: number;
  documentState:
    | 'STATE_ACTIVE'
    | 'STATE_PENDING'
    | 'STATE_FAILED'
    | 'STATE_UNSPECIFIED'
    | 'NOT_UPLOADED';
  hashMatches: boolean;
  fileSearchReady: boolean;
  matchingDocName?: string;
  allDocuments: GeminiDocument[];
  errorMessage?: string;
}

export const PDF_BOOK_SPECS: Record<string, PdfBookSpec> = {
  ips: {
    subjectId: 'ips',
    subjectName: 'IPS',
    defaultTitle: 'Ilmu Pengetahuan Sosial untuk SMP/MTs Kelas IX (Kemendikbudristek, 2022)',
    candidatePaths: ['Materi_Mapel/IPS-BS-KLS-IX.pdf', 'IPS-BS-KLS-IX.pdf'],
    storeDisplayName: 'study-center-ips-bs-ix-v1',
    documentDisplayName: 'IPS-BS-KLS-IX.pdf',
    expectedKeywords: ['ilmu pengetahuan sosial', 'ips', 'smp'],
  },
  'pendidikan-pancasila': {
    subjectId: 'pendidikan-pancasila',
    subjectName: 'Pendidikan Pancasila',
    defaultTitle:
      'Pendidikan Pancasila untuk SMP/MTs Kelas IX (Kemendikbudristek, Edisi Revisi 2023)',
    candidatePaths: [
      'Materi_Mapel/Pendidikan-Pancasila-BS-KLS-IX.pdf',
      'Pendidikan-Pancasila-BS-KLS-IX.pdf',
    ],
    storeDisplayName: 'study-center-pp-bs-ix-v1',
    documentDisplayName: 'Pendidikan-Pancasila-BS-KLS-IX.pdf',
    expectedKeywords: ['pendidikan pancasila', 'pancasila', 'smp'],
  },
  'bahasa-inggris': {
    subjectId: 'bahasa-inggris',
    subjectName: 'Bahasa Inggris',
    defaultTitle: 'English for Nusantara untuk SMP/MTs Kelas IX (Kemendikbudristek, 2022)',
    candidatePaths: [
      'Materi_Mapel/Inggris_BS_KLS_IX_compressed.pdf',
      'Inggris_BS_KLS_IX_compressed.pdf',
      'Materi_Mapel/Inggris_BS_KLS_IX.pdf',
      'Inggris_BS_KLS_IX.pdf',
      'Materi_Mapel/Inggris-BS-KLS-IX.pdf',
      'Inggris-BS-KLS-IX.pdf',
      'Materi_Mapel/Bahasa-Inggris-BS-KLS-IX.pdf',
    ],
    storeDisplayName: 'study-center-eng-bs-ix-v1',
    documentDisplayName: 'Inggris_BS_KLS_IX_compressed.pdf',
    expectedKeywords: ['english', 'bahasa inggris', 'nusantara'],
    printedPageOffset: 24, // perkiraan hasil pengukuran, belum diverifikasi manual
  },
};

export function formatPageLabel(
  spec: PdfBookSpec | undefined,
  pdfPage: number
): string {
  if (spec?.printedPageOffset && pdfPage > spec.printedPageOffset) {
    return `Hal. ${pdfPage - spec.printedPageOffset} (PDF hal. ${pdfPage})`;
  }
  return `Hal. PDF ${pdfPage}`;
}

const REMOTE_INSPECTION_TTL_MS = 30_000;
const pdfCache = new Map<string, CachedPdfBook>();
const pdfLoadPromises = new Map<string, Promise<CachedPdfBook>>();
const remoteInspectionCache = new Map<string, RemoteStoreInspection>();
const syncInFlightPromises = new Map<string, Promise<PdfBookStatus>>();
const lastSyncErrors = new Map<string, string>();

function resolveSafeWorkspaceFile(relativePath: string): string | null {
  const root = path.resolve(process.cwd());
  const resolved = path.resolve(root, relativePath);
  if (!resolved.startsWith(root + path.sep)) {
    return null;
  }
  return resolved;
}

function findPdfPathForSpec(spec: PdfBookSpec): {
  absPath: string | null;
  relativePath: string | null;
} {
  for (const rel of spec.candidatePaths) {
    const abs = resolveSafeWorkspaceFile(rel);
    if (abs && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      return { absPath: abs, relativePath: rel };
    }
  }

  // Fallback scan inside Materi_Mapel/ for matching filename if renamed cleanly
  const materiDir = resolveSafeWorkspaceFile('Materi_Mapel');
  if (materiDir && fs.existsSync(materiDir) && fs.statSync(materiDir).isDirectory()) {
    const entries = fs.readdirSync(materiDir);
    for (const entry of entries) {
      if (!entry.toLowerCase().endsWith('.pdf')) continue;
      const norm = entry.toLowerCase();
      const matched =
        (spec.subjectId === 'bahasa-inggris' && norm.includes('inggris')) ||
        (spec.subjectId === 'ips' && norm.includes('ips')) ||
        (spec.subjectId === 'pendidikan-pancasila' && norm.includes('pancasila'));
      if (matched) {
        const rel = path.posix.join('Materi_Mapel', entry);
        const abs = resolveSafeWorkspaceFile(rel);
        if (abs && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
          return { absPath: abs, relativePath: rel };
        }
      }
    }
  }

  return { absPath: null, relativePath: null };
}

export function getPdfBookSpec(subjectId?: string): PdfBookSpec | undefined {
  if (!subjectId) return undefined;
  return PDF_BOOK_SPECS[subjectId];
}

export function hasPdfBookForSubject(subjectId?: string): boolean {
  if (!subjectId) return false;
  const spec = PDF_BOOK_SPECS[subjectId];
  if (!spec) return false;
  return Boolean(findPdfPathForSpec(spec).absPath);
}

function getFileSignature(absPath: string | null): string {
  if (!absPath || !fs.existsSync(absPath)) return 'missing';
  const stat = fs.statSync(absPath);
  return `${stat.size}:${Math.floor(stat.mtimeMs)}`;
}

async function extractPdfPagesFromDisk(spec: PdfBookSpec): Promise<CachedPdfBook> {
  const { absPath, relativePath } = findPdfPathForSpec(spec);
  const signature = getFileSignature(absPath);

  if (!absPath || !relativePath || !fs.existsSync(absPath)) {
    return {
      spec,
      resolvedRelativePath: null,
      signature: 'missing',
      fullSha256: '',
      shortHash: '',
      available: false,
      readable: false,
      verifiedTitle: spec.defaultTitle,
      pageCount: 0,
      nonEmptyPages: 0,
      pages: [],
      errorMessage: `PDF ${spec.subjectName} (${spec.documentDisplayName}) belum ditemukan di repository.`,
    };
  }

  let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
  try {
    const fileBuffer = fs.readFileSync(absPath);
    const fullSha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const shortHash = fullSha256.slice(0, 12);
    const rawBytes = new Uint8Array(fileBuffer);

    loadingTask = pdfjsLib.getDocument({
      data: rawBytes,
      useWorkerFetch: false,
      verbosity: 0,
    });
    const doc = await loadingTask.promise;
    const meta = await doc.getMetadata().catch(() => null);
    const metaInfo = (meta?.info ?? {}) as Record<string, unknown>;
    const metaTitle =
      typeof metaInfo.Title === 'string' ? metaInfo.Title.trim() : '';

    const pages: PdfPageRecord[] = [];
    let nonEmptyPages = 0;

    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const rawText = textContent.items
        .map((item) => ('str' in item ? String(item.str) : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (rawText.length > 0) {
        nonEmptyPages++;
        pages.push({
          pageNumber,
          text: rawText,
          normText: normalizeSearchText(rawText),
        });
      }
      page.cleanup();
    }

    const totalPages = doc.numPages;
    await loadingTask.destroy();

    const openingSample = pages
      .slice(0, 4)
      .map((p) => p.normText)
      .join(' ');
    const titleMatchedInOpening = spec.expectedKeywords.some(
      (kw) => openingSample.includes(kw) || metaTitle.toLowerCase().includes(kw)
    );

    const verifiedTitle =
      metaTitle.length >= 12 &&
      spec.expectedKeywords.some((kw) => metaTitle.toLowerCase().includes(kw))
        ? metaTitle
        : spec.defaultTitle;

    if (nonEmptyPages === 0) {
      return {
        spec,
        resolvedRelativePath: relativePath,
        signature,
        fullSha256,
        shortHash,
        available: true,
        readable: false,
        verifiedTitle,
        pageCount: totalPages,
        nonEmptyPages: 0,
        pages: [],
        errorMessage: `PDF ${relativePath} tidak memiliki lapisan teks yang dapat dibaca.`,
      };
    }

    if (!titleMatchedInOpening && nonEmptyPages < 5) {
      return {
        spec,
        resolvedRelativePath: relativePath,
        signature,
        fullSha256,
        shortHash,
        available: true,
        readable: false,
        verifiedTitle,
        pageCount: totalPages,
        nonEmptyPages,
        pages: [],
        errorMessage: `Isi ${relativePath} tidak sesuai dengan mata pelajaran ${spec.subjectName}.`,
      };
    }

    return {
      spec,
      resolvedRelativePath: relativePath,
      signature,
      fullSha256,
      shortHash,
      available: true,
      readable: true,
      verifiedTitle,
      pageCount: totalPages,
      nonEmptyPages,
      pages,
    };
  } catch (err) {
    if (loadingTask) {
      try {
        await loadingTask.destroy();
      } catch {
        // ignore cleanup error
      }
    }
    const msg = err instanceof Error ? err.message : String(err);
    return {
      spec,
      resolvedRelativePath: relativePath,
      signature,
      fullSha256: '',
      shortHash: '',
      available: true,
      readable: false,
      verifiedTitle: spec.defaultTitle,
      pageCount: 0,
      nonEmptyPages: 0,
      pages: [],
      errorMessage: `Gagal membaca PDF ${relativePath}: ${msg}`,
    };
  }
}

export async function loadPdfBook(subjectId: string): Promise<CachedPdfBook | null> {
  const spec = PDF_BOOK_SPECS[subjectId];
  if (!spec) return null;

  const { absPath } = findPdfPathForSpec(spec);
  const currentSig = getFileSignature(absPath);
  const cached = pdfCache.get(subjectId);
  if (cached && cached.signature === currentSig) {
    return cached;
  }

  const pending = pdfLoadPromises.get(subjectId);
  if (pending) {
    return pending;
  }

  const task = extractPdfPagesFromDisk(spec)
    .then((result) => {
      pdfCache.set(subjectId, result);
      pdfLoadPromises.delete(subjectId);
      return result;
    })
    .catch((err) => {
      pdfLoadPromises.delete(subjectId);
      throw err;
    });

  pdfLoadPromises.set(subjectId, task);
  return task;
}

function documentMatchesHash(doc: GeminiDocument, localBook: CachedPdfBook): boolean {
  if (!localBook.fullSha256) return false;
  const metaMatch = doc.customMetadata?.some(
    (m) => m.key === 'sha256' && m.stringValue === localBook.fullSha256
  );
  if (metaMatch) return true;
  const expectedDisplayName = `${localBook.spec.documentDisplayName}#${localBook.shortHash}`;
  return doc.displayName === expectedDisplayName;
}

function getErrorStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const obj = err as { status?: unknown; code?: unknown; error?: { code?: unknown; status?: unknown } };
  const candidates = [obj.status, obj.code, obj.error?.code, obj.error?.status];
  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

function isTransientRemoteError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('UNAVAILABLE') ||
    msg.includes('INTERNAL') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('TIMEOUT')
  );
}

async function withRemoteRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i + 1 < attempts && isTransientRemoteError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 450 * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function inspectRemoteStore(
  ai: GoogleGenAI,
  localBook: CachedPdfBook,
  bypassCache = false
): Promise<RemoteStoreInspection> {
  const subjectId = localBook.spec.subjectId;
  const cached = remoteInspectionCache.get(subjectId);
  if (
    !bypassCache &&
    cached &&
    cached.fileSha256 === localBook.fullSha256 &&
    Date.now() - cached.checkedAtMs < REMOTE_INSPECTION_TTL_MS
  ) {
    return cached;
  }

  try {
    const storeScan = await withRemoteRetry(async () => {
      let targetStoreName: string | undefined;
      let activeDocumentsCount = 0;
      let pendingDocumentsCount = 0;
      let failedDocumentsCount = 0;

      const storesPager = await ai.fileSearchStores.list({ config: { pageSize: 20 } });
      for await (const store of storesPager) {
        if (store.displayName === localBook.spec.storeDisplayName && store.name) {
          targetStoreName = store.name;
          activeDocumentsCount = Number(store.activeDocumentsCount ?? 0);
          pendingDocumentsCount = Number(store.pendingDocumentsCount ?? 0);
          failedDocumentsCount = Number(store.failedDocumentsCount ?? 0);
          break;
        }
      }
      return {
        targetStoreName,
        activeDocumentsCount,
        pendingDocumentsCount,
        failedDocumentsCount,
      };
    });

    const {
      targetStoreName,
      activeDocumentsCount,
      pendingDocumentsCount,
      failedDocumentsCount,
    } = storeScan;

    if (!targetStoreName) {
      const inspection: RemoteStoreInspection = {
        checkedAtMs: Date.now(),
        fileSha256: localBook.fullSha256,
        activeDocumentsCount: 0,
        pendingDocumentsCount: 0,
        failedDocumentsCount: 0,
        documentState: 'NOT_UPLOADED',
        hashMatches: false,
        fileSearchReady: false,
        allDocuments: [],
      };
      remoteInspectionCache.set(subjectId, inspection);
      return inspection;
    }

    const allDocuments = await withRemoteRetry(async () => {
      const docsPager = await ai.fileSearchStores.documents.list({
        parent: targetStoreName,
        config: { pageSize: 20 },
      });
      const docs: GeminiDocument[] = [];
      for await (const doc of docsPager) {
        docs.push(doc);
      }
      return docs;
    });

    const matchingDocs = allDocuments.filter((d) => documentMatchesHash(d, localBook));
    const activeMatching = matchingDocs.find(
      (d) => d.state === DocumentState.STATE_ACTIVE
    );
    const pendingMatching = matchingDocs.find(
      (d) => d.state === DocumentState.STATE_PENDING
    );
    const failedMatching = matchingDocs.find(
      (d) => d.state === DocumentState.STATE_FAILED
    );

    let documentState: RemoteStoreInspection['documentState'] = 'NOT_UPLOADED';
    if (activeMatching) {
      documentState = 'STATE_ACTIVE';
    } else if (pendingMatching || pendingDocumentsCount > 0) {
      documentState = 'STATE_PENDING';
    } else if (failedMatching) {
      documentState = 'STATE_FAILED';
    } else if (allDocuments.length > 0) {
      // Only outdated version or non-matching docs exist
      documentState =
        (allDocuments[0].state as RemoteStoreInspection['documentState']) ??
        'STATE_UNSPECIFIED';
    }

    const hashMatches = Boolean(activeMatching);
    const fileSearchReady = Boolean(
      localBook.available &&
        localBook.readable &&
        activeMatching &&
        activeMatching.state === DocumentState.STATE_ACTIVE
    );

    const inspection: RemoteStoreInspection = {
      checkedAtMs: Date.now(),
      fileSha256: localBook.fullSha256,
      storeName: targetStoreName,
      activeDocumentsCount,
      pendingDocumentsCount,
      failedDocumentsCount,
      documentState,
      hashMatches,
      fileSearchReady,
      matchingDocName: activeMatching?.name,
      allDocuments,
    };
    remoteInspectionCache.set(subjectId, inspection);
    return inspection;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      checkedAtMs: Date.now(),
      fileSha256: localBook.fullSha256,
      activeDocumentsCount: 0,
      pendingDocumentsCount: 0,
      failedDocumentsCount: 0,
      documentState: 'NOT_UPLOADED',
      hashMatches: false,
      fileSearchReady: false,
      allDocuments: [],
      errorMessage: `Gagal memeriksa File Search Store: ${msg.slice(0, 180)}`,
    };
  }
}

function buildStatusFromParts(
  localBook: CachedPdfBook,
  remote: RemoteStoreInspection | null,
  aiAvailable: boolean
): PdfBookStatus {
  const fileName = localBook.resolvedRelativePath
    ? path.basename(localBook.resolvedRelativePath)
    : localBook.spec.documentDisplayName;

  if (!localBook.available) {
    return {
      available: false,
      readable: false,
      title: localBook.verifiedTitle,
      fileName,
      pages: 0,
      nonEmptyPages: 0,
      fileSearchReady: false,
      documentState: 'NOT_UPLOADED',
      hashMatches: false,
      statusCode: 'pdf_missing',
      statusLabel: 'PDF belum ditemukan',
      error: localBook.errorMessage,
    };
  }

  if (!localBook.readable) {
    return {
      available: true,
      readable: false,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash || undefined,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      documentState: 'NOT_UPLOADED',
      hashMatches: false,
      statusCode: 'pdf_read_error',
      statusLabel: 'Gagal membaca PDF',
      error: localBook.errorMessage,
    };
  }

  if (!aiAvailable) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      documentState: 'NOT_UPLOADED',
      hashMatches: false,
      statusCode: 'ai_error',
      statusLabel: 'Koneksi AI bermasalah',
      error: 'GEMINI_API_KEY belum tersedia di server.',
    };
  }

  if (remote?.errorMessage) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      storeName: remote.storeName,
      documentState: remote.documentState,
      hashMatches: false,
      activeDocumentsCount: remote.activeDocumentsCount,
      pendingDocumentsCount: remote.pendingDocumentsCount,
      failedDocumentsCount: remote.failedDocumentsCount,
      statusCode: 'ai_error',
      statusLabel: 'Koneksi AI bermasalah',
      error: remote.errorMessage,
    };
  }

  if (remote?.fileSearchReady) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: true,
      storeName: remote.storeName,
      documentState: remote.documentState,
      hashMatches: true,
      activeDocumentsCount: remote.activeDocumentsCount,
      pendingDocumentsCount: remote.pendingDocumentsCount,
      failedDocumentsCount: remote.failedDocumentsCount,
      statusCode: 'indexed',
      statusLabel: 'Buku berhasil diindeks',
    };
  }

  if (remote?.documentState === 'STATE_PENDING' || (remote?.pendingDocumentsCount ?? 0) > 0) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      storeName: remote?.storeName,
      documentState: 'STATE_PENDING',
      hashMatches: false,
      activeDocumentsCount: remote?.activeDocumentsCount ?? 0,
      pendingDocumentsCount: remote?.pendingDocumentsCount ?? 0,
      failedDocumentsCount: remote?.failedDocumentsCount ?? 0,
      statusCode: 'indexing',
      statusLabel: 'Buku sedang diindeks',
    };
  }

  if (remote?.documentState === 'STATE_FAILED') {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      storeName: remote.storeName,
      documentState: 'STATE_FAILED',
      hashMatches: false,
      activeDocumentsCount: remote.activeDocumentsCount,
      pendingDocumentsCount: remote.pendingDocumentsCount,
      failedDocumentsCount: remote.failedDocumentsCount,
      statusCode: 'pdf_read_error',
      statusLabel: 'Gagal membaca PDF',
      error: 'Proses indeks dokumen pada Gemini File Search Store gagal.',
    };
  }

  if (syncInFlightPromises.has(localBook.spec.subjectId)) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      storeName: remote?.storeName,
      documentState: remote?.documentState ?? 'STATE_PENDING',
      hashMatches: false,
      activeDocumentsCount: remote?.activeDocumentsCount ?? 0,
      pendingDocumentsCount: remote?.pendingDocumentsCount ?? 0,
      failedDocumentsCount: remote?.failedDocumentsCount ?? 0,
      statusCode: 'indexing',
      statusLabel: 'Buku sedang diindeks',
    };
  }

  const syncErr = lastSyncErrors.get(localBook.spec.subjectId);
  if (syncErr) {
    return {
      available: true,
      readable: true,
      title: localBook.verifiedTitle,
      fileName,
      fileHash: localBook.shortHash,
      pages: localBook.pageCount,
      nonEmptyPages: localBook.nonEmptyPages,
      fileSearchReady: false,
      storeName: remote?.storeName,
      documentState: remote?.documentState ?? 'NOT_UPLOADED',
      hashMatches: false,
      activeDocumentsCount: remote?.activeDocumentsCount ?? 0,
      pendingDocumentsCount: remote?.pendingDocumentsCount ?? 0,
      failedDocumentsCount: remote?.failedDocumentsCount ?? 0,
      statusCode: 'ai_error',
      statusLabel: 'Koneksi AI bermasalah',
      error: syncErr,
    };
  }

  let statusCode: PdfBookStatusCode = 'preparing';
  let statusLabel = 'Sedang menyiapkan buku';
  if (remote?.storeName && remote.activeDocumentsCount > 0 && !remote.hashMatches) {
    statusCode = 'preparing';
    statusLabel = 'Sedang menyiapkan buku';
  }

  return {
    available: true,
    readable: true,
    title: localBook.verifiedTitle,
    fileName,
    fileHash: localBook.shortHash,
    pages: localBook.pageCount,
    nonEmptyPages: localBook.nonEmptyPages,
    fileSearchReady: false,
    storeName: remote?.storeName,
    documentState: remote?.documentState ?? 'NOT_UPLOADED',
    hashMatches: false,
    activeDocumentsCount: remote?.activeDocumentsCount ?? 0,
    pendingDocumentsCount: remote?.pendingDocumentsCount ?? 0,
    failedDocumentsCount: remote?.failedDocumentsCount ?? 0,
    statusCode,
    statusLabel,
  };
}

/**
 * Stateless, cold-start-safe Store verification for AI Tutor chat.
 * NEVER runs blocking uploads during user chat requests.
 */
export async function getVerifiedFileSearchStoreForChat(
  ai: GoogleGenAI | null,
  subjectId?: string
): Promise<{
  storeName: string | null;
  status: PdfBookStatus | null;
}> {
  if (!subjectId || !PDF_BOOK_SPECS[subjectId]) {
    return { storeName: null, status: null };
  }
  const localBook = await loadPdfBook(subjectId);
  if (!localBook) return { storeName: null, status: null };

  if (!ai || !localBook.available || !localBook.readable) {
    return {
      storeName: null,
      status: buildStatusFromParts(localBook, null, Boolean(ai)),
    };
  }

  const remote = await inspectRemoteStore(ai, localBook, false);
  const status = buildStatusFromParts(localBook, remote, true);
  return {
    storeName: status.fileSearchReady && remote.storeName ? remote.storeName : null,
    status,
  };
}

/**
 * Full indexing/sync flow separated from chat queries.
 * Verifies file SHA-256, deletes stale/old-hash documents, uploads current PDF,
 * waits for indexing completion, and confirms DocumentState.STATE_ACTIVE.
 */
export async function syncPdfBookToFileSearchStore(
  ai: GoogleGenAI,
  subjectId: string
): Promise<PdfBookStatus> {
  const existingFlight = syncInFlightPromises.get(subjectId);
  if (existingFlight) {
    return existingFlight;
  }

  const runSync = async (): Promise<PdfBookStatus> => {
    const localBook = await loadPdfBook(subjectId);
    if (!localBook) {
      return {
        available: false,
        readable: false,
        pages: 0,
        nonEmptyPages: 0,
        fileSearchReady: false,
        statusCode: 'pdf_missing',
        statusLabel: 'PDF belum ditemukan',
        error: `Mapel ${subjectId} tidak terdaftar untuk PDF.`,
      };
    }

    if (!localBook.available || !localBook.readable || !localBook.resolvedRelativePath) {
      return buildStatusFromParts(localBook, null, true);
    }

    const absPath = resolveSafeWorkspaceFile(localBook.resolvedRelativePath);
    if (!absPath || !fs.existsSync(absPath)) {
      return buildStatusFromParts(localBook, null, true);
    }

    try {
      lastSyncErrors.delete(subjectId);
      const initialRemote = await inspectRemoteStore(ai, localBook, true);
      let targetStoreName = initialRemote.storeName;

      if (!targetStoreName) {
        const created = await withRemoteRetry(() =>
          ai.fileSearchStores.create({
            config: { displayName: localBook.spec.storeDisplayName },
          })
        );
        targetStoreName = created.name;
      }

      if (!targetStoreName) {
        throw new Error('Gagal membuat FileSearchStore di Gemini.');
      }

      // Clean up stale / failed / old-version documents so old versions never pile up
      for (const oldDoc of initialRemote.allDocuments) {
        if (!oldDoc.name) continue;
        const isCurrentActiveOrPending =
          documentMatchesHash(oldDoc, localBook) &&
          (oldDoc.state === DocumentState.STATE_ACTIVE ||
            oldDoc.state === DocumentState.STATE_PENDING);
        if (!isCurrentActiveOrPending) {
          try {
            await ai.fileSearchStores.documents.delete({
              name: oldDoc.name,
              config: { force: true },
            });
          } catch (delErr) {
            console.warn(
              `[PDF RAG] Gagal menghapus dokumen versi lama (${oldDoc.name}):`,
              delErr instanceof Error ? delErr.message : String(delErr)
            );
          }
        }
      }

      // Re-check whether current SHA-256 is already STATE_ACTIVE or STATE_PENDING
      const refreshedRemote = await inspectRemoteStore(ai, localBook, true);
      if (refreshedRemote.fileSearchReady) {
        lastSyncErrors.delete(subjectId);
        return buildStatusFromParts(localBook, refreshedRemote, true);
      }

      const expectedDisplayName = `${localBook.spec.documentDisplayName}#${localBook.shortHash}`;
      const alreadyPending = refreshedRemote.allDocuments.some(
        (d) => documentMatchesHash(d, localBook) && d.state === DocumentState.STATE_PENDING
      );

      if (!alreadyPending) {
        let operation = await withRemoteRetry(() =>
          ai.fileSearchStores.uploadToFileSearchStore({
            fileSearchStoreName: targetStoreName,
            file: absPath,
            config: {
              mimeType: 'application/pdf',
              displayName: expectedDisplayName,
              customMetadata: [
                { key: 'sha256', stringValue: localBook.fullSha256 },
                { key: 'subjectId', stringValue: localBook.spec.subjectId },
                { key: 'title', stringValue: localBook.verifiedTitle.slice(0, 200) },
              ],
            },
          })
        );

        const opStart = Date.now();
        while (!operation.done && Date.now() - opStart < 180_000) {
          await new Promise((resolve) => setTimeout(resolve, 2500));
          operation = await withRemoteRetry(() => ai.operations.get({ operation }));
        }
      }

      // Confirm DocumentState.STATE_ACTIVE via documents.list
      const verifyStart = Date.now();
      let finalRemote = await inspectRemoteStore(ai, localBook, true);
      while (
        !finalRemote.fileSearchReady &&
        finalRemote.documentState === 'STATE_PENDING' &&
        Date.now() - verifyStart < 60_000
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        finalRemote = await inspectRemoteStore(ai, localBook, true);
      }

      lastSyncErrors.delete(subjectId);
      return buildStatusFromParts(localBook, finalRemote, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastSyncErrors.set(subjectId, msg.slice(0, 220));
      console.warn(`[PDF RAG] Sync gagal (${subjectId}):`, msg.slice(0, 200));
      return {
        available: localBook.available,
        readable: localBook.readable,
        title: localBook.verifiedTitle,
        fileName: localBook.spec.documentDisplayName,
        fileHash: localBook.shortHash || undefined,
        pages: localBook.pageCount,
        nonEmptyPages: localBook.nonEmptyPages,
        fileSearchReady: false,
        statusCode: 'ai_error',
        statusLabel: 'Koneksi AI bermasalah',
        error: msg.slice(0, 200),
      };
    }
  };

  const promise = runSync().finally(() => {
    syncInFlightPromises.delete(subjectId);
  });
  syncInFlightPromises.set(subjectId, promise);
  return promise;
}

export async function syncAllPdfsToFileSearchStore(
  ai: GoogleGenAI,
  targetSubjectId?: string
): Promise<Record<string, PdfBookStatus>> {
  const subjectIds =
    targetSubjectId && PDF_BOOK_SPECS[targetSubjectId]
      ? [targetSubjectId]
      : Object.keys(PDF_BOOK_SPECS);

  const results: Record<string, PdfBookStatus> = {};
  for (const sid of subjectIds) {
    results[sid] = await syncPdfBookToFileSearchStore(ai, sid);
  }
  return results;
}

export function warmUpPdfResources(ai: GoogleGenAI | null): void {
  void (async () => {
    for (const subjectId of Object.keys(PDF_BOOK_SPECS)) {
      try {
        const book = await loadPdfBook(subjectId);
        if (ai && book?.available && book.readable) {
          await syncPdfBookToFileSearchStore(ai, subjectId);
        }
      } catch (err) {
        console.warn(`[PDF RAG] Gagal pre-load PDF ${subjectId}:`, err);
      }
    }
  })();
}

export function getAllPdfStatusesSync(): Record<string, PdfBookStatus> {
  const out: Record<string, PdfBookStatus> = {};
  for (const spec of Object.values(PDF_BOOK_SPECS)) {
    const { absPath, relativePath } = findPdfPathForSpec(spec);
    const exists = Boolean(absPath && fs.existsSync(absPath));
    const cached = pdfCache.get(spec.subjectId);
    const remote = remoteInspectionCache.get(spec.subjectId) ?? null;

    if (cached) {
      out[spec.subjectId] = buildStatusFromParts(cached, remote, true);
    } else if (!exists) {
      out[spec.subjectId] = {
        available: false,
        readable: false,
        title: spec.defaultTitle,
        fileName: spec.documentDisplayName,
        pages: 0,
        nonEmptyPages: 0,
        fileSearchReady: false,
        documentState: 'NOT_UPLOADED',
        hashMatches: false,
        statusCode: 'pdf_missing',
        statusLabel: 'PDF belum ditemukan',
        error: `PDF ${spec.subjectName} (${spec.documentDisplayName}) belum ditemukan di repository.`,
      };
    } else {
      out[spec.subjectId] = {
        available: true,
        readable: true,
        title: spec.defaultTitle,
        fileName: relativePath ? path.basename(relativePath) : spec.documentDisplayName,
        pages: 0,
        nonEmptyPages: 0,
        fileSearchReady: Boolean(remote?.fileSearchReady),
        storeName: remote?.storeName,
        documentState: remote?.documentState ?? 'NOT_UPLOADED',
        hashMatches: Boolean(remote?.hashMatches),
        activeDocumentsCount: remote?.activeDocumentsCount ?? 0,
        pendingDocumentsCount: remote?.pendingDocumentsCount ?? 0,
        failedDocumentsCount: remote?.failedDocumentsCount ?? 0,
        statusCode: remote?.fileSearchReady ? 'indexed' : 'preparing',
        statusLabel: remote?.fileSearchReady
          ? 'Buku berhasil diindeks'
          : 'Sedang menyiapkan buku',
      };
    }
  }
  return out;
}

export async function getAllPdfStatuses(
  ai: GoogleGenAI | null = null,
  bypassCache = false
): Promise<Record<string, PdfBookStatus>> {
  const out: Record<string, PdfBookStatus> = {};
  await Promise.all(
    Object.keys(PDF_BOOK_SPECS).map(async (subjectId) => {
      const localBook = await loadPdfBook(subjectId).catch(() => null);
      if (!localBook) return;
      if (!ai || !localBook.available || !localBook.readable) {
        out[subjectId] = buildStatusFromParts(localBook, null, Boolean(ai));
        return;
      }
      const remote = await inspectRemoteStore(ai, localBook, bypassCache);
      out[subjectId] = buildStatusFromParts(localBook, remote, true);
    })
  );
  return out;
}

function escapeRegexLiteral(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countTokenOccurrences(normText: string, token: string): number {
  if (!normText || !token) return 0;
  if (/^[a-z0-9-]+$/i.test(token)) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegexLiteral(token)}(?:$|[^a-z0-9])`, 'g');
    let count = 0;
    while (re.exec(normText) !== null && count < 6) {
      count++;
    }
    return count;
  }
  return normText.includes(token) ? 1 : 0;
}

export async function retrievePdfBookPages(
  subjectId: string,
  query: string,
  limit = 4
): Promise<{
  bookTitle: string;
  available: boolean;
  readable: boolean;
  sources: TutorLocalSource[];
  contexts: { source: TutorLocalSource; fullText: string }[];
}> {
  const spec = PDF_BOOK_SPECS[subjectId];
  if (!spec) {
    return {
      bookTitle: '',
      available: false,
      readable: false,
      sources: [],
      contexts: [],
    };
  }

  const book = await loadPdfBook(subjectId);
  if (!book || !book.available || !book.readable) {
    return {
      bookTitle: book?.verifiedTitle ?? spec.defaultTitle,
      available: Boolean(book?.available),
      readable: false,
      sources: [],
      contexts: [],
    };
  }

  const tokens = tokenizeQuery(query);
  const normQuery = normalizeSearchText(query);
  if (tokens.length === 0) {
    return {
      bookTitle: book.verifiedTitle,
      available: true,
      readable: true,
      sources: [],
      contexts: [],
    };
  }

  const scored: { page: PdfPageRecord; score: number }[] = [];

  for (const page of book.pages) {
    if (page.normText.length < 40) continue;

    let score = 0;
    if (normQuery.length >= 6 && page.normText.includes(normQuery)) {
      score += 24;
    }

    let distinctTokensHit = 0;
    let semanticTokensHit = 0;

    for (const tok of tokens) {
      const isPlainNumber = /^\d+$/.test(tok);
      const hits = countTokenOccurrences(page.normText, tok);
      if (hits > 0) {
        distinctTokensHit++;
        if (!isPlainNumber) semanticTokensHit++;
        score += isPlainNumber
          ? Math.min(hits, 2) * 2
          : 5 + Math.min(hits - 1, 3) * 2;
      }
    }

    if (semanticTokensHit === 0) continue;
    if (tokens.length >= 3 && distinctTokensHit < 2 && score < 14) continue;

    if (
      page.normText.includes('daftar isi') ||
      page.normText.includes('daftar gambar') ||
      page.normText.includes('daftar tabel')
    ) {
      score = Math.max(1, score - 6);
    }

    if (page.text.length >= 400) {
      score += 2;
    }

    if (score >= 7) {
      scored.push({ page, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.page.pageNumber - b.page.pageNumber);

  if (scored.length === 0) {
    return {
      bookTitle: book.verifiedTitle,
      available: true,
      readable: true,
      sources: [],
      contexts: [],
    };
  }

  const topScore = scored[0].score;
  const minKeep = Math.max(7, Math.floor(topScore * 0.55));
  const selected = scored.filter((item) => item.score >= minKeep).slice(0, limit);

  const sources: TutorLocalSource[] = [];
  const contexts: { source: TutorLocalSource; fullText: string }[] = [];

  for (const { page } of selected) {
    const pageLabel = formatPageLabel(spec, page.pageNumber);
    const src: TutorLocalSource = {
      chunkId: `pdf-${subjectId}-p${page.pageNumber}`,
      subjectId,
      subjectName: spec.subjectName,
      groupId: 'pdf-book',
      groupTitle: 'Buku Paket PDF',
      sectionTitle: `${book.verifiedTitle} · ${pageLabel}`,
      sourceKind: 'pdf-book',
      bookTitle: book.verifiedTitle,
      pageNumber: page.pageNumber,
      pageLabel,
      snippet: page.text.slice(0, 260),
    };
    sources.push(src);
    contexts.push({
      source: src,
      fullText: page.text.slice(0, 3200),
    });
  }

  return {
    bookTitle: book.verifiedTitle,
    available: true,
    readable: true,
    sources,
    contexts,
  };
}

/**
 * Matches an excerpt returned by Gemini File Search back to an actual PDF page
 * only when there is high textual overlap (never guesses page numbers).
 */
export async function matchExcerptToPdfPage(
  subjectId: string,
  excerptText: string
): Promise<number | undefined> {
  const book = await loadPdfBook(subjectId);
  if (!book || !book.available || !book.readable || !excerptText) return undefined;

  const normExcerpt = normalizeSearchText(excerptText);
  if (normExcerpt.length < 24) return undefined;

  // 1. Try direct 40-char sliding phrase substring match
  const words = normExcerpt.split(' ').filter(Boolean);
  for (let i = 0; i + 6 <= Math.min(words.length, 30); i += 3) {
    const phrase = words.slice(i, i + 6).join(' ');
    if (phrase.length < 20) continue;
    for (const page of book.pages) {
      if (page.normText.includes(phrase)) {
        return page.pageNumber;
      }
    }
  }

  return undefined;
}
