import rawJson from '../../../Bank_Soal_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.json';
import rawMarkdown from '../../../Paket_Belajar_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.md?raw';
import { Subject, ValidationIssue } from '../../types/study';
import { buildPendidikanPancasilaSubjectFromInputs, RawPancasilaJson } from './builder';

export function buildPendidikanPancasilaSubject(): {
  subject: Subject;
  issues: ValidationIssue[];
} {
  return buildPendidikanPancasilaSubjectFromInputs(rawJson as RawPancasilaJson, rawMarkdown);
}
