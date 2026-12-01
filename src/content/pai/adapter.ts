import rawPaiJson from './Bank_Soal_PAI_Kelas_9_UAS_Semester_1.json';
import rawPaiMarkdown from './Paket_Belajar_PAI_Kelas_9_UAS_Semester_1.md?raw';
import { Subject, ValidationIssue } from '../../types/study';
import { buildPaiSubjectFromInputs, RawPaiJson } from './builder';

export function buildPaiSubject(): { subject: Subject; issues: ValidationIssue[] } {
  return buildPaiSubjectFromInputs(rawPaiJson as RawPaiJson, rawPaiMarkdown);
}
