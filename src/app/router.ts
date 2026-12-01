export type AppRoute =
  | { name: 'home' }
  | { name: 'subjects' }
  | { name: 'subject-detail'; subjectId: string }
  | { name: 'materials'; subjectId: string; groupId?: string }
  | { name: 'tutor'; subjectId?: string; groupId?: string; reviewQuestionId?: string }
  | { name: 'quiz-setup'; subjectId?: string }
  | { name: 'quiz-session' }
  | { name: 'quiz-result'; attemptId: string }
  | { name: 'history' }
  | { name: 'settings' };

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { name: 'home' };

  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart ?? '');

  if (segments[0] === 'mapel') {
    if (segments.length === 1) {
      return { name: 'subjects' };
    }
    const subjectId = decodeURIComponent(segments[1]);
    if (segments[2] === 'materi') {
      const groupId = params.get('topik') ?? undefined;
      return { name: 'materials', subjectId, groupId };
    }
    if (segments[2] === 'bank-soal') {
      return { name: 'quiz-setup', subjectId };
    }
    if (segments[2] === 'latihan') {
      return { name: 'quiz-setup', subjectId };
    }
    return { name: 'subject-detail', subjectId };
  }

  if (segments[0] === 'bank-soal') {
    const subjectId = params.get('mapel') ?? undefined;
    return { name: 'quiz-setup', subjectId };
  }

  if (segments[0] === 'tutor') {
    const subjectId = params.get('mapel') ?? undefined;
    const groupId = params.get('topik') ?? undefined;
    const reviewQuestionId = params.get('soal') ?? undefined;
    return { name: 'tutor', subjectId, groupId, reviewQuestionId };
  }

  if (segments[0] === 'latihan') {
    const subjectId = params.get('mapel') ?? undefined;
    return { name: 'quiz-setup', subjectId };
  }

  if (segments[0] === 'sesi') {
    return { name: 'quiz-session' };
  }

  if (segments[0] === 'hasil' && segments[1]) {
    return { name: 'quiz-result', attemptId: decodeURIComponent(segments[1]) };
  }

  if (segments[0] === 'riwayat') {
    return { name: 'history' };
  }

  if (segments[0] === 'pengaturan') {
    return { name: 'settings' };
  }

  return { name: 'home' };
}

export function buildHashUrl(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'subjects':
      return '#/mapel';
    case 'subject-detail':
      return `#/mapel/${encodeURIComponent(route.subjectId)}`;
    case 'materials': {
      const base = `#/mapel/${encodeURIComponent(route.subjectId)}/materi`;
      return route.groupId ? `${base}?topik=${encodeURIComponent(route.groupId)}` : base;
    }
    case 'tutor': {
      const params = new URLSearchParams();
      if (route.subjectId) params.set('mapel', route.subjectId);
      if (route.groupId) params.set('topik', route.groupId);
      if (route.reviewQuestionId) params.set('soal', route.reviewQuestionId);
      const q = params.toString();
      return q ? `#/tutor?${q}` : '#/tutor';
    }
    case 'quiz-setup':
      return route.subjectId
        ? `#/mapel/${encodeURIComponent(route.subjectId)}/latihan`
        : '#/latihan';
    case 'quiz-session':
      return '#/sesi';
    case 'quiz-result':
      return `#/hasil/${encodeURIComponent(route.attemptId)}`;
    case 'history':
      return '#/riwayat';
    case 'settings':
      return '#/pengaturan';
  }
}

export function navigateTo(route: AppRoute): void {
  const nextHash = buildHashUrl(route);
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}
