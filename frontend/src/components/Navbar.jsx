import { useState } from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';

const LINKS = [
  ['#accueil', 'Accueil'],
  ['#apropos', 'À propos'],
  ['#competences', 'Compétences'],
  ['#services', 'Services'],
  ['#projets', 'Projets'],
  ['#formation', 'Formation'],
  ['#contact', 'Contact'],
];

export default function Navbar({ theme, onToggleTheme }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          MALAN<span>ABOYA</span>
        </Link>
        <button type="button" className="burger" onClick={() => setOpen(!open)}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={open} aria-controls="main-navigation">
          {open ? '✕' : '☰'}
        </button>
        <nav id="main-navigation" aria-label="Navigation principale" className={`nav-links ${open ? 'open' : ''}`}>
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </nav>
      </div>
    </header>
  );
}
