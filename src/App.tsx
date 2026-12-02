import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ResumeModal } from './components/ResumeModal';
import { AdminEditModal, type EditTarget } from './components/AdminEditModal';
import { HomePage } from './pages/HomePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortfolioProvider } from './context/PortfolioContext';

export function App() {
  const [resumeOpen, setResumeOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);

  return (
    <PortfolioProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
          <Navbar onOpenResume={() => setResumeOpen(true)} />
          <div className="flex-1">
            <Routes>
              <Route
                path="/"
                element={
                  <HomePage
                    onOpenResume={() => setResumeOpen(true)}
                    onEdit={setEditTarget}
                  />
                }
              />
              <Route
                path="/projects/:slug"
                element={<ProjectDetailPage onEdit={setEditTarget} />}
              />
              <Route path="/admin" element={<AdminLoginPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
          <Footer />
          <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
          <AdminEditModal
            target={editTarget}
            onClose={() => setEditTarget(null)}
          />
        </div>
      </BrowserRouter>
    </PortfolioProvider>
  );
}

export default App;
