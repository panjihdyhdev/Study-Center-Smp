import rawJson from '../../../Bank_Soal_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.json';
import rawMarkdown from '../../../Paket_Belajar_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.md?raw';
import { Subject, ValidationIssue } from '../../types/study';
import { buildIpsSubjectFromInputs, RawIpsJson } from './builder';

export function buildIpsSubject(): { subject: Subject; issues: ValidationIssue[] } {
  return buildIpsSubjectFromInputs(rawJson as RawIpsJson, rawMarkdown);
}
