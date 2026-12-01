import rawMtkJson from './Bank_Soal_MTK_Kelas_9_UAS_Semester_1.json';
import rawMtkMarkdown from './Paket_Belajar_MTK_Kelas_9_UAS_Semester_1.md?raw';
import { Subject, ValidationIssue } from '../../types/study';
import { buildMatematikaSubjectFromInputs, RawMtkJson } from './builder';

export function buildMatematikaSubject(): { subject: Subject; issues: ValidationIssue[] } {
  return buildMatematikaSubjectFromInputs(rawMtkJson as RawMtkJson, rawMtkMarkdown);
}
