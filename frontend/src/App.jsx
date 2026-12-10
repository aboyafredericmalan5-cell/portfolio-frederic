import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import LegalPage from './pages/LegalPage.jsx';
import WhatsAppButton from './components/WhatsAppButton.jsx';
import './styles/global.css';

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);
  return [theme, () => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))];
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  // Effacer l'éventuel jeton conservé par une ancienne version du site.
  useEffect(() => { localStorage.removeItem('admin_token'); }, []);
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Home theme={theme} onToggleTheme={toggleTheme} />} />
        <Route path="/mentions-legales" element={<LegalPage type="legal" theme={theme} onToggleTheme={toggleTheme} />} />
        <Route path="/confidentialite" element={<LegalPage type="privacy" theme={theme} onToggleTheme={toggleTheme} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <WhatsAppButton />
    </BrowserRouter>
  );
}
