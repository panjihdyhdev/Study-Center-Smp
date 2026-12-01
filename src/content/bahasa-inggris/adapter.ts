import rawJson from '../../../Bank_Soal_Bahasa_Inggris_Kelas_9_UAS_Semester_1.json';
import rawMarkdown from '../../../Paket_Belajar_Bahasa_Inggris_Kelas_9_UAS_Semester_1.md?raw';
import { Subject, ValidationIssue } from '../../types/study';
import { buildBahasaInggrisSubjectFromInputs, RawBahasaInggrisJson } from './builder';

export function buildBahasaInggrisSubject(): { subject: Subject; issues: ValidationIssue[] } {
  return buildBahasaInggrisSubjectFromInputs(rawJson as RawBahasaInggrisJson, rawMarkdown);
}
