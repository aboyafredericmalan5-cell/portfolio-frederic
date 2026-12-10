import { Link } from 'react-router-dom';

export default function Footer({ profile }) {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-identity">
          <strong>{profile?.full_name || 'MALAN ABOYA FRÉDÉRIC'}</strong>
          {profile?.email && <div><a href={`mailto:${profile.email}`}>{profile.email}</a></div>}
          {profile?.phone && <div><a href={`tel:${profile.phone.replace(/\s+/g, '')}`}>{profile.phone}</a></div>}
          {profile?.location && <div>{profile.location}</div>}
        </div>
        <nav className="footer-legal" aria-label="Informations légales">
          <Link to="/mentions-legales">Mentions légales</Link>
          <Link to="/confidentialite">Confidentialité</Link>
        </nav>
        <div className="socials">
          {profile?.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer" aria-label="GitHub">GH</a>}
          {profile?.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer" aria-label="LinkedIn">in</a>}
          {profile?.twitter_url && <a href={profile.twitter_url} target="_blank" rel="noreferrer" aria-label="Twitter / X">𝕏</a>}
        </div>
        <small style={{ color: 'var(--text-soft)' }}>© {year} — Tous droits réservés</small>
      </div>
    </footer>
  );
}
