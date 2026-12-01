import React, { useEffect, useState } from 'react';
import { AppRoute, parseHashRoute } from './app/router';
import { StudyProvider, useStudy } from './app/StudyContext';
import { AppShell } from './components/AppShell';
import { NameEntryScreen } from './components/NameEntryScreen';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { MaterialsPage } from './pages/MaterialsPage';
import { QuizResultPage } from './pages/QuizResultPage';
import { QuizSessionPage } from './pages/QuizSessionPage';
import { QuizSetupPage } from './pages/QuizSetupPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { TutorPage } from './pages/TutorPage';

function AppRouterView() {
  const { studentProfile } = useStudy();
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(window.location.hash)
  );

  useEffect(() => {
    const syncAndNormalizeHash = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (/bank-soal/i.test(window.location.hash) && parsed.name === 'quiz-setup') {
        const target = parsed.subjectId
          ? `#/mapel/${encodeURIComponent(parsed.subjectId)}/latihan`
          : '#/latihan';
        window.history.replaceState(null, '', target);
      }
      setRoute(parsed);
    };
    syncAndNormalizeHash();
    window.addEventListener('hashchange', syncAndNormalizeHash);
    return () => window.removeEventListener('hashchange', syncAndNormalizeHash);
  }, []);

  if (!studentProfile) {
    return <NameEntryScreen />;
  }

  const renderPage = () => {
    switch (route.name) {
      case 'home':
        return <HomePage />;
      case 'subjects':
        return <SubjectsPage />;
      case 'subject-detail':
        return <SubjectDetailPage subjectId={route.subjectId} />;
      case 'materials':
        return <MaterialsPage subjectId={route.subjectId} groupId={route.groupId} />;
      case 'tutor':
        return (
          <TutorPage
            initialSubjectId={route.subjectId}
            initialGroupId={route.groupId}
            reviewQuestionId={route.reviewQuestionId}
          />
        );
      case 'quiz-setup':
        return <QuizSetupPage initialSubjectId={route.subjectId} />;
      case 'quiz-session':
        return <QuizSessionPage />;
      case 'quiz-result':
        return <QuizResultPage attemptId={route.attemptId} />;
      case 'history':
        return <HistoryPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return <AppShell route={route}>{renderPage()}</AppShell>;
}

export default function App() {
  return (
    <StudyProvider>
      <AppRouterView />
    </StudyProvider>
  );
}
