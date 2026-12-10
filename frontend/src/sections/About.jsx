import Reveal from '../components/Reveal.jsx';

export default function About({ profile }) {
  return (
    <section id="apropos" className="section">
      <div className="container about-layout">
        <Reveal>
          <span className="eyebrow">01 / À propos</span>
          <h2 className="section-title">Du sens derrière <span>chaque ligne.</span></h2>
          <p className="section-sub">À la croisée de la technique et de l’expérience utilisateur.</p>
        </Reveal>
        <Reveal>
          <div className="about-content">
            <p className="about-lead">{profile?.bio}</p>
            <p>Mon approche : un code soigné, une architecture claire et des interfaces accessibles — du premier prototype au déploiement.</p>
            <div className="about-details">
              {profile?.location && <div><span>LOCALISATION</span><strong>{profile.location}</strong></div>}
              {profile?.email && <div><span>CONTACT</span><a href={`mailto:${profile.email}`}>{profile.email}</a></div>}
              {profile?.website && <div><span>SITE WEB</span><a href={profile.website} target="_blank" rel="noreferrer">Visiter le site ↗</a></div>}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
