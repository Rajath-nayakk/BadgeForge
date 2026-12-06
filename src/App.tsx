import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './client/AppContext';
import { SidebarLayout } from './components/SidebarLayout';
import { AchievementsPage } from './pages/AchievementsPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { CommunityPage } from './pages/CommunityPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { OverviewPage } from './pages/OverviewPage';
import { RoadmapPage } from './pages/RoadmapPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <SidebarLayout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/analyzer" element={<AnalyzerPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SidebarLayout>
      </AppProvider>
    </BrowserRouter>
  );
}
