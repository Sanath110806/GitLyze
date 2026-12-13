import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { SiteBackground } from './components/SiteBackground';
import { LandingPage } from './pages/LandingPage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ChatPage } from './pages/ChatPage';

function AppShell() {
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const hideNavbar = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="relative min-h-screen">
      <SiteBackground subtle={!isLanding} />
      {!hideNavbar && <Navbar />}
      <div className="relative z-10 min-h-screen flex flex-col">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/analysis/:id" element={<AnalysisPage />} />
          <Route path="/analysis/:id/chat" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
