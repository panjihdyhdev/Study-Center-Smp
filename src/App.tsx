import React, { useEffect, useState } from 'react';
import { AppRoute, parseHashRoute } from './app/router';
import { StudyProvider } from './app/StudyContext';
import { AppShell } from './components/AppShell';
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
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
