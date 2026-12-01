import {
  OPTION_IDS,
  OptionId,
  Question,
  QuizAttempt,
  QuizMode,
  QuizResponse,
  QuizSession,
  ShuffledOption,
  Subject,
} from '../../types/study';

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function selectQuestionsForQuiz(subject: Subject, count: number): Question[] {
  if (!Number.isInteger(count) || count <= 0) {
    throw new Error('Jumlah soal harus lebih dari 0.');
  }
  if (count > subject.questions.length) {
    throw new Error(
      `Jumlah soal yang diminta (${count}) melebihi bank soal ${subject.shortName} yang tersedia (${subject.questions.length} soal).`
    );
  }

  if (count === subject.questions.length) {
    return shuffleArray(subject.questions);
  }

  const byGroup = new Map<string, Question[]>();
  for (const group of subject.groups) {
    byGroup.set(group.id, []);
  }
  for (const q of subject.questions) {
    const list = byGroup.get(q.groupId) ?? [];
    list.push(q);
    byGroup.set(q.groupId, list);
  }

  const shuffledPools = new Map<string, Question[]>();
  for (const [groupId, qs] of byGroup.entries()) {
    shuffledPools.set(groupId, shuffleArray(qs));
  }

  const selected: Question[] = [];
  const usedIds = new Set<string>();

  if (subject.selectionStrategy === 'balanced-chapter') {
    const groupIds = subject.groups
      .map((g) => g.id)
      .filter((id) => (shuffledPools.get(id)?.length ?? 0) > 0);
    const baseQuota = Math.floor(count / groupIds.length);
    const remainder = count % groupIds.length;
    const rotatedGroups = shuffleArray(groupIds);

    groupIds.forEach((groupId) => {
      const pool = shuffledPools.get(groupId) ?? [];
      const takeCount = Math.min(baseQuota, pool.length);
      for (let i = 0; i < takeCount; i++) {
        const q = pool.shift();
        if (q && !usedIds.has(q.id)) {
          selected.push(q);
          usedIds.add(q.id);
        }
      }
    });

    let guard = 0;
    while (selected.length < count && guard < subject.questions.length * 2) {
      const groupId = rotatedGroups[guard % rotatedGroups.length];
      const pool = shuffledPools.get(groupId) ?? [];
      const q = pool.shift();
      if (q && !usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
      if (guard >= rotatedGroups.length && remainder === 0 && selected.length === count) {
        break;
      }
      guard++;
    }
  } else {
    const activeGroupIds = shuffleArray(
      subject.groups.map((g) => g.id).filter((id) => (shuffledPools.get(id)?.length ?? 0) > 0)
    );
    let cursor = 0;
    let emptyRounds = 0;

    while (selected.length < count && activeGroupIds.length > 0 && emptyRounds < activeGroupIds.length) {
      const groupId = activeGroupIds[cursor % activeGroupIds.length];
      const pool = shuffledPools.get(groupId) ?? [];
      if (pool.length > 0) {
        const q = pool.shift();
        if (q && !usedIds.has(q.id)) {
          selected.push(q);
          usedIds.add(q.id);
        }
        emptyRounds = 0;
      } else {
        emptyRounds++;
      }
      cursor++;
    }
  }

  if (selected.length !== count) {
    throw new Error(`Gagal memilih tepat ${count} soal unik untuk ${subject.shortName}.`);
  }

  return shuffleArray(selected);
}

export function createQuizSession(
  subject: Subject,
  requestedSize: number,
  mode: QuizMode,
  timerEnabled: boolean,
  secondsPerQuestion: number
): QuizSession {
  const chosenQuestions = selectQuestionsForQuiz(subject, requestedSize);
  const questionOrder = chosenQuestions.map((q) => q.id);

  const optionOrders: Record<string, OptionId[]> = {};
  for (const q of chosenQuestions) {
    optionOrders[q.id] = shuffleArray(OPTION_IDS);
  }

  const totalTimerSeconds = timerEnabled ? Math.max(60, Math.round(requestedSize * secondsPerQuestion)) : 0;
  const now = Date.now();

  return {
    id: `sess-${now}-${Math.random().toString(36).slice(2, 7)}`,
    subjectId: subject.id,
    mode,
    requestedSize,
    createdAt: new Date(now).toISOString(),
    questionOrder,
    optionOrders,
    answers: {},
    flagged: {},
    currentIndex: 0,
    timerState: {
      enabled: timerEnabled,
      totalSeconds: totalTimerSeconds,
      remainingSeconds: totalTimerSeconds,
      lastUpdatedAt: now,
      deadlineAt: timerEnabled ? now + totalTimerSeconds * 1000 : null,
    },
    elapsedSeconds: 0,
    startedAt: now,
  };
}

export function computeRemainingSeconds(session: QuizSession, nowMs: number = Date.now()): number {
  if (!session.timerState.enabled) return 0;
  if (typeof session.timerState.deadlineAt === 'number' && Number.isFinite(session.timerState.deadlineAt)) {
    return Math.max(0, Math.ceil((session.timerState.deadlineAt - nowMs) / 1000));
  }
  const delta = Math.max(0, Math.floor((nowMs - (session.timerState.lastUpdatedAt || nowMs)) / 1000));
  return Math.max(0, session.timerState.remainingSeconds - delta);
}

export function computeElapsedSeconds(session: QuizSession, nowMs: number = Date.now()): number {
  if (typeof session.startedAt === 'number' && Number.isFinite(session.startedAt)) {
    return Math.max(session.elapsedSeconds || 0, Math.floor((nowMs - session.startedAt) / 1000));
  }
  const delta = Math.max(0, Math.floor((nowMs - (session.timerState.lastUpdatedAt || nowMs)) / 1000));
  return Math.max(0, (session.elapsedSeconds || 0) + delta);
}

export function getDisplayOptions(question: Question, optionOrder?: OptionId[]): ShuffledOption[] {
  const order = optionOrder && optionOrder.length === 4 ? optionOrder : [...OPTION_IDS];
  return order.map((originalOptionId, index) => ({
    originalOptionId,
    displayLabel: OPTION_IDS[index],
    text: question.options[originalOptionId],
  }));
}

export function calculateScorePercentage(correct: number, total: number): number {
  if (total <= 0) {
    throw new Error('Tidak dapat menghitung nilai untuk sesi dengan 0 soal.');
  }
  return Math.round((correct / total) * 100);
}

export function scoreQuizSession(
  subject: Subject,
  session: QuizSession,
  durationSeconds: number
): QuizAttempt {
  const total = session.questionOrder.length;
  if (total <= 0) {
    throw new Error('Sesi tidak memiliki soal untuk dinilai.');
  }

  const questionMap = new Map(subject.questions.map((q) => [q.id, q]));
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  const responses: QuizResponse[] = [];

  for (const qId of session.questionOrder) {
    const question = questionMap.get(qId);
    if (!question) {
      throw new Error(`Soal ${qId} tidak ditemukan di bank soal ${subject.shortName}.`);
    }

    const selectedOriginalOptionId = session.answers[qId] ?? null;
    const isCorrect = selectedOriginalOptionId !== null && selectedOriginalOptionId === question.answer;

    if (selectedOriginalOptionId === null) {
      blank++;
    } else if (isCorrect) {
      correct++;
    } else {
      wrong++;
    }

    responses.push({
      questionId: qId,
      groupId: question.groupId,
      selectedOriginalOptionId,
      correctOriginalOptionId: question.answer,
      displayOrder: session.optionOrders[qId] ?? [...OPTION_IDS],
      isCorrect,
    });
  }

  const score = calculateScorePercentage(correct, total);

  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subjectId: subject.id,
    mode: session.mode,
    finishedAt: new Date().toISOString(),
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    total,
    correct,
    wrong,
    blank,
    score,
    responses,
  };
}
