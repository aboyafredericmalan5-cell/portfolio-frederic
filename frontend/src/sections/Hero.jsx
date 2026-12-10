import { useState } from 'react';
import Reveal from '../components/Reveal.jsx';
import { downloadCv } from '../services/cv.js';
import { mediaUrl } from '../services/api.js';

export default function Hero({ profile, stats, skills, education }) {
  const [pdfError, setPdfError] = useState(false);
  const name = profile?.full_name || 'MALAN ABOYA FRÉDÉRIC';
  const initials = name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  async function saveCv() {
    setPdfError(false);
    try {
      await downloadCv(profile, skills, education);
    } catch {
      setPdfError(true);
    }
  }

  return (
    <section id="accueil" className="hero">
      <div className="container hero-grid">
        <Reveal className="hero-copy">
          <p className="hero-greeting">Bonjour, je suis</p>
          <h1 className={name.length > 18 ? 'hero-name-long' : undefined}>{name}<span className="hero-period">.</span></h1>
          {profile?.title && <p className="hero-role">{profile.title}</p>}
          <p className="hero-description">{profile?.bio}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#projets">Découvrir mes projets <span aria-hidden="true">↗</span></a>
            <a className="btn btn-ghost" href="#contact">Me contacter <span aria-hidden="true">→</span></a>
          </div>
          <button type="button" className="text-link hero-download" onClick={saveCv}>
            <span aria-hidden="true">↓</span> Télécharger mon CV (.pdf)
          </button>
          {pdfError && <p role="alert" className="pdf-error">Le CV ne peut pas être généré pour le moment. Veuillez réessayer.</p>}
          {profile && stats && (
            <div className="hero-stats" aria-label="En chiffres">
              {[[stats.projects, 'Projets'], [stats.skills, 'Compétences'], [stats.services, 'Services']].map(([number, label]) => (
                <div className="hero-stat" key={label}><strong>{String(number).padStart(2, '0')}</strong><span>{label}</span></div>
              ))}
            </div>
          )}
        </Reveal>
        <Reveal className="hero-visual-wrap">
          <div className="hero-visual">
            <div className="hero-photo">
              {profile?.photo_url ? <img src={mediaUrl(profile.photo_url)} alt={`Portrait de ${name}`} /> : <span aria-hidden="true">{initials}</span>}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
