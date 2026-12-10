import { useState } from 'react';
import Reveal from '../components/Reveal.jsx';

const CATEGORIES = [
  ['Toutes', 'Toutes'], ['Frontend', 'Frontend'], ['Backend', 'Backend'],
  ['Database', 'Base de données'], ['Tools', 'Outils'],
];

export default function Skills({ skills }) {
  const [cat, setCat] = useState('Toutes');
  const filtered = cat === 'Toutes' ? skills : skills.filter((skill) => skill.category === cat);
  const labelFor = (value) => CATEGORIES.find(([key]) => key === value)?.[1] || value;
  return (
    <section id="competences" className="section skills-section">
      <div className="container">
        <Reveal>
          <span className="eyebrow">02 / Compétences</span>
          <h2 className="section-title">Ma boîte à <span>outils.</span></h2>
          <p className="section-sub">Les technologies que j’utilise pour donner vie aux projets, du premier pixel à la base de données.</p>
          <div className="filter-pills skills-filters" aria-label="Filtrer les compétences">
            {CATEGORIES.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={cat === key}
                className={`filter-pill ${cat === key ? 'selected' : ''}`} onClick={() => setCat(key)}>{label}</button>
            ))}
          </div>
        </Reveal>
        {filtered.length ? <div className="grid grid-3 skill-grid">
          {filtered.map((skill) => (
            <Reveal key={skill.id}>
              <div className="card skill-card">
                <div className="skill-meta"><h3>{skill.name}</h3><span className="skill-mark" aria-hidden="true">↗</span></div>
                <div className="skill-category">{labelFor(skill.category)}</div>
              </div>
            </Reveal>
          ))}
        </div> : <p className="empty-state">Aucune compétence dans cette catégorie.</p>}
      </div>
    </section>
  );
}
