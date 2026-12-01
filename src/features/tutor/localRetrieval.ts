import rawMtkMarkdown from '../../content/matematika/Paket_Belajar_MTK_Kelas_9_UAS_Semester_1.md?raw';
import { extractMtkStrategySection } from '../../content/matematika/builder';
import { SUBJECT_REGISTRY } from '../../content/registry';
import rawBolaJson from '../../../docs/Rumus_Tiga_Model_Bola_Kelas_9.json';
import { TutorLocalSource } from '../../types/study';
import {
  buildChunksFromSubjects,
  buildSupplementaryChunks,
  ContentChunk,
  getSuggestedQuestions,
  RawBolaModelsJson,
  retrieveRelevantChunks,
  verifyMathCalculation,
} from './retrievalCore';

let cachedChunks: ContentChunk[] | null = null;

export function getLocalTutorChunks(): ContentChunk[] {
  if (!cachedChunks) {
    const extras = buildSupplementaryChunks({
      mtkStrategyText: extractMtkStrategySection(rawMtkMarkdown),
      bolaRawJson: rawBolaJson as unknown as RawBolaModelsJson,
    });
    cachedChunks = buildChunksFromSubjects(SUBJECT_REGISTRY, extras);
  }
  return cachedChunks;
}

export function searchLocalStudyMaterials(
  query: string,
  options?: {
    subjectId?: string;
    groupId?: string;
    limit?: number;
    strictSubjectFilter?: boolean;
  }
): TutorLocalSource[] {
  return retrieveRelevantChunks(getLocalTutorChunks(), query, options);
}

export { getSuggestedQuestions, verifyMathCalculation };
