import React, { useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProgressProvider } from './store/progressStore';
import { SkipLink } from './components/layout/SkipLink';
import { TopNavBar } from './components/layout/TopNavBar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ShortcutsModal } from './components/exam/ShortcutsModal';
import { PartHubPage } from './pages/PartHubPage';
import { FullStudyPage } from './pages/FullStudyPage';
import { PracticePage } from './pages/PracticePage';
import { MockExamPage } from './pages/MockExamPage';
import { ReviewPage } from './pages/ReviewPage';

const AppShell: React.FC = () => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const location = useLocation();

  // Practice and Mock workspaces render their own focused sticky toolbar at top-0
  const isWorkspaceRoute =
    location.pathname.startsWith('/practice/') ||
    location.pathname.startsWith('/mock/');

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: 'var(--color-background)',
        color: 'var(--color-foreground)',
      }}
    >
      <SkipLink />
      {!isWorkspaceRoute ? (
        <TopNavBar onOpenShortcuts={() => setShortcutsOpen(true)} />
      ) : null}

      <Routes>
        <Route path="/" element={<PartHubPage />} />
        <Route path="/full" element={<FullStudyPage />} />
        <Route
          path="/practice/:testId/:partId"
          element={
            <PracticePage
              onOpenShortcuts={() => setShortcutsOpen(true)}
              shortcutsOpen={shortcutsOpen}
            />
          }
        />
        <Route
          path="/mock/:testId/:paperId"
          element={
            <MockExamPage
              onOpenShortcuts={() => setShortcutsOpen(true)}
              shortcutsOpen={shortcutsOpen}
            />
          }
        />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <MobileBottomNav />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ProgressProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </ProgressProvider>
  );
};

export default App;
