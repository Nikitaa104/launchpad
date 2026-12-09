import { AppProvider, useApp } from './context/AppContext.tsx';
import { AppShell } from './components/layout/AppShell.tsx';
import { LandingPage } from './components/landing/LandingPage.tsx';
import { AuthView } from './components/auth/AuthView.tsx';
import { DashboardView } from './components/dashboard/DashboardView.tsx';
import { SheetsView } from './components/sheets/SheetsView.tsx';
import { ProblemDetailView } from './components/problem/ProblemDetailView.tsx';
import { RoadmapsView } from './components/roadmaps/RoadmapsView.tsx';
import { PracticeView } from './components/practice/PracticeView.tsx';
import { PlacementPrepView } from './components/placement/PlacementPrepView.tsx';
import { ProfileView } from './components/profile/ProfileView.tsx';
import { AdminView } from './components/admin/AdminView.tsx';
import { GlobalSearchModal } from './components/ui/GlobalSearchModal.tsx';
import { ToastContainer } from './components/ui/ToastContainer.tsx';

function LaunchpadRouter() {
  const { view } = useApp();

  if (view === 'landing') {
    return <LandingPage />;
  }

  if (view === 'auth') {
    return <AuthView />;
  }

  return (
    <AppShell>
      {view === 'dashboard' && <DashboardView />}
      {view === 'sheets' && <SheetsView />}
      {view === 'problem' && <ProblemDetailView />}
      {view === 'roadmaps' && <RoadmapsView />}
      {view === 'practice' && <PracticeView />}
      {view === 'placement' && <PlacementPrepView />}
      {view === 'profile' && <ProfileView />}
      {view === 'admin' && <AdminView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <LaunchpadRouter />
      <GlobalSearchModal />
      <ToastContainer />
    </AppProvider>
  );
}
