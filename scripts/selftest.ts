import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildBahasaInggrisSubjectFromInputs,
  type RawBahasaInggrisJson,
} from '../src/content/bahasa-inggris/builder.ts';
import {
  buildIpsSubjectFromInputs,
  type RawIpsJson,
} from '../src/content/ips/builder.ts';
import {
  buildMatematikaSubjectFromInputs,
  type RawMtkJson,
} from '../src/content/matematika/builder.ts';
import {
  buildPaiSubjectFromInputs,
  type RawPaiJson,
} from '../src/content/pai/builder.ts';
import {
  buildPendidikanPancasilaSubjectFromInputs,
  type RawPancasilaJson,
} from '../src/content/pendidikan-pancasila/builder.ts';
import {
  createQuizSession,
  scoreQuizSession,
  selectQuestionsForQuiz,
} from '../src/features/quiz/quizEngine.ts';
import { verifyMathCalculation } from '../src/features/tutor/retrievalCore.ts';
import type { OptionId, Subject, ValidationIssue } from '../src/types/study.ts';

function readWorkspaceFile(relPath: string): string {
  const abs = path.resolve(process.cwd(), relPath);
  assert.ok(fs.existsSync(abs), `File tidak ditemukan: ${relPath}`);
  return fs.readFileSync(abs, 'utf-8');
}

function readWorkspaceJson<T>(relPath: string): T {
  return JSON.parse(readWorkspaceFile(relPath)) as T;
}

function assertNoBuildErrors(subjectId: string, issues: ValidationIssue[]): void {
  const errors = issues.filter((i) => i.severity === 'error');
  assert.equal(
    errors.length,
    0,
    `Error membangun mapel ${subjectId}: ${errors.map((e) => e.message).join('; ')}`
  );
}

function testMathVerification(): void {
  const c1 = verifyMathCalculation('Bola, diameter 7 cm');
  assert.ok(c1, 'Kasus 1 harus menghasilkan verifikasi hitung');
  assert.ok(c1.includes('22/7'), `Kasus 1 harus memakai 22/7, hasil: ${c1}`);
  assert.ok(
    /179[.,]67/.test(c1),
    `Kasus 1 volume harus 179.67 / 179,67, hasil: ${c1}`
  );
  assert.ok(c1.includes('154'), `Kasus 1 luas permukaan harus 154, hasil: ${c1}`);

  const c2 = verifyMathCalculation('Tabung, d = 21 cm, t = 10 cm');
  assert.ok(c2, 'Kasus 2 harus menghasilkan verifikasi hitung');
  assert.ok(c2.includes('3465'), `Kasus 2 volume harus 3465, hasil: ${c2}`);
  assert.ok(c2.includes('660'), `Kasus 2 selimut harus 660, hasil: ${c2}`);
  assert.ok(c2.includes('1353'), `Kasus 2 tertutup harus 1353, hasil: ${c2}`);

  const c3 = verifyMathCalculation('Tabung, r = 7 cm, t = 10 cm');
  assert.ok(c3, 'Kasus 3 harus menghasilkan verifikasi hitung');
  assert.ok(c3.includes('1540'), `Kasus 3 volume harus 1540, hasil: ${c3}`);

  const c4 = verifyMathCalculation('Sebuah tabung tingginya 20 cm, jari-jari alasnya 3,5 cm');
  assert.ok(c4, 'Kasus 4 harus menghasilkan verifikasi hitung');
  assert.ok(c4.includes('770'), `Kasus 4 volume harus 770, hasil: ${c4}`);
  assert.ok(c4.includes('440'), `Kasus 4 selimut harus 440, hasil: ${c4}`);
  assert.ok(c4.includes('517'), `Kasus 4 tertutup harus 517, hasil: ${c4}`);

  const c5 = verifyMathCalculation('Kerucut, jari-jari 5 cm, garis pelukis 13 cm');
  assert.ok(c5, 'Kasus 5 harus menghasilkan verifikasi hitung');
  assert.ok(c5.includes('t = 12'), `Kasus 5 tinggi harus t = 12, hasil: ${c5}`);
  assert.ok(c5.includes('314'), `Kasus 5 volume harus 314, hasil: ${c5}`);
  assert.ok(c5.includes('3,14'), `Kasus 5 harus memakai 3,14, hasil: ${c5}`);

  const c6 = verifyMathCalculation('Titik (3, 4) ditranslasikan oleh (2, −1)');
  assert.ok(c6, 'Kasus 6 harus menghasilkan verifikasi hitung');
  assert.ok(c6.includes('(5, 3)'), `Kasus 6 hasil harus (5, 3), hasil: ${c6}`);
  assert.ok(c6.includes('4 + (−1)'), `Kasus 6 harus format 4 + (−1), hasil: ${c6}`);
  assert.ok(!c6.includes('4 + -1'), `Kasus 6 tidak boleh berisi 4 + -1, hasil: ${c6}`);

  const c7 = verifyMathCalculation('apa itu bola');
  assert.equal(c7, undefined, `Kasus 7 harus undefined, hasil: ${String(c7)}`);
}

function buildAllSubjectsFromDisk(): Subject[] {
  const mtk = buildMatematikaSubjectFromInputs(
    readWorkspaceJson<RawMtkJson>('src/content/matematika/Bank_Soal_MTK_Kelas_9_UAS_Semester_1.json'),
    readWorkspaceFile('src/content/matematika/Paket_Belajar_MTK_Kelas_9_UAS_Semester_1.md')
  );
  assertNoBuildErrors('matematika', mtk.issues);

  const pai = buildPaiSubjectFromInputs(
    readWorkspaceJson<RawPaiJson>('src/content/pai/Bank_Soal_PAI_Kelas_9_UAS_Semester_1.json'),
    readWorkspaceFile('src/content/pai/Paket_Belajar_PAI_Kelas_9_UAS_Semester_1.md')
  );
  assertNoBuildErrors('pai', pai.issues);

  const eng = buildBahasaInggrisSubjectFromInputs(
    readWorkspaceJson<RawBahasaInggrisJson>('Bank_Soal_Bahasa_Inggris_Kelas_9_UAS_Semester_1.json'),
    readWorkspaceFile('Paket_Belajar_Bahasa_Inggris_Kelas_9_UAS_Semester_1.md')
  );
  assertNoBuildErrors('bahasa-inggris', eng.issues);

  const pp = buildPendidikanPancasilaSubjectFromInputs(
    readWorkspaceJson<RawPancasilaJson>('Bank_Soal_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.json'),
    readWorkspaceFile('Paket_Belajar_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.md')
  );
  assertNoBuildErrors('pendidikan-pancasila', pp.issues);

  const ips = buildIpsSubjectFromInputs(
    readWorkspaceJson<RawIpsJson>('Bank_Soal_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.json'),
    readWorkspaceFile('Paket_Belajar_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.md')
  );
  assertNoBuildErrors('ips', ips.issues);

  return [mtk.subject, pai.subject, eng.subject, pp.subject, ips.subject];
}

function testQuizSelectionAndScoring(subjects: Subject[]): void {
  assert.equal(subjects.length, 5, 'Harus ada tepat 5 mata pelajaran.');

  for (const subject of subjects) {
    assert.ok(
      subject.allowedQuizSizes.length > 0,
      `Mapel ${subject.id} tidak memiliki allowedQuizSizes.`
    );

    for (const size of subject.allowedQuizSizes) {
      for (let i = 0; i < 100; i++) {
        const picked = selectQuestionsForQuiz(subject, size);
        assert.equal(
          picked.length,
          size,
          `selectQuestionsForQuiz(${subject.id}, ${size}) mengembalikan ${picked.length} soal.`
        );
        const uniqueIds = new Set(picked.map((q) => q.id));
        assert.equal(
          uniqueIds.size,
          size,
          `selectQuestionsForQuiz(${subject.id}, ${size}) memiliki ID duplikat.`
        );
      }
    }

    const questionById = new Map(subject.questions.map((q) => [q.id, q]));
    const sampleSize = subject.allowedQuizSizes[0];

    const allCorrectSession = createQuizSession(subject, sampleSize, 'exam', false, 60);
    const correctAnswers: Record<string, OptionId> = {};
    for (const qId of allCorrectSession.questionOrder) {
      const q = questionById.get(qId);
      assert.ok(q, `Soal ${qId} tidak ditemukan.`);
      correctAnswers[qId] = q.answer;
    }
    allCorrectSession.answers = correctAnswers;
    const perfectAttempt = scoreQuizSession(subject, allCorrectSession, 120);
    assert.equal(
      perfectAttempt.score,
      100,
      `Semua benar untuk ${subject.id} harus bernilai 100.`
    );
    assert.equal(perfectAttempt.blank, 0);

    const allBlankSession = createQuizSession(subject, sampleSize, 'exam', false, 60);
    allBlankSession.answers = {};
    const zeroAttempt = scoreQuizSession(subject, allBlankSession, 120);
    assert.equal(
      zeroAttempt.score,
      0,
      `Semua kosong untuk ${subject.id} harus bernilai 0.`
    );
    assert.equal(zeroAttempt.blank, sampleSize);
  }
}

function main(): void {
  testMathVerification();
  const subjects = buildAllSubjectsFromDisk();
  testQuizSelectionAndScoring(subjects);
  console.log(
    `OK: 7 kasus hitung, ${subjects.length} mapel, seleksi 100x per ukuran, dan penilaian kuis lolos.`
  );
}

try {
  main();
} catch (err) {
  console.error('SELFTEST GAGAL:', err);
  process.exit(1);
}
