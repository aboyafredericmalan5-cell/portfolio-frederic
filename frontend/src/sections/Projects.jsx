import { useMemo, useState } from 'react';
import ProjectCard from '../components/ProjectCard.jsx';
import Reveal from '../components/Reveal.jsx';

const tokens = (value) => (value || '').split(',').map((t) => t.trim()).filter(Boolean);
const normalize = (value) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function Projects({ projects }) {
  const [query, setQuery] = useState('');
  const [tech, setTech] = useState('Toutes');
  const techs = useMemo(() => {
    const byName = new Map();
    projects.forEach((p) => tokens(p.tech_stack).forEach((t) => byName.set(normalize(t), t)));
    return ['Toutes', ...Array.from(byName.values()).sort((a, b) => a.localeCompare(b, 'fr'))];
  }, [projects]);

  const filtered = projects.filter((project) => {
    const q = normalize(query.trim());
    const matchesQuery = !q || normalize(`${project.title || ''} ${project.description || ''} ${project.tech_stack || ''}`).includes(q);
    const matchesTech = tech === 'Toutes' || tokens(project.tech_stack).some((item) => normalize(item) === normalize(tech));
    return matchesQuery && matchesTech;
  });

  return (
    <section id="projets" className="section projects-section">
      <div className="container">
        <Reveal>
          <div className="section-heading-row">
            <div>
              <span className="eyebrow">04 / Projets</span>
              <h2 className="section-title">Des idées devenues <span>réalité.</span></h2>
              <p className="section-sub">Une sélection de projets pensés pour être aussi utiles qu’agréables à utiliser.</p>
            </div>
            <span className="section-side-note">UN APERÇU DE MON TRAVAIL ↗</span>
          </div>
          <div className="project-filters">
            <div className="project-search">
              <span aria-hidden="true">⌕</span>
              <input type="search" aria-label="Rechercher un projet" placeholder="Rechercher un projet…" value={query}
                onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="filter-pills" aria-label="Filtrer par technologie">
              {techs.map((item) => (
                <button key={item} type="button" aria-pressed={tech === item}
                  className={`filter-pill ${tech === item ? 'selected' : ''}`} onClick={() => setTech(item)}>{item}</button>
              ))}
            </div>
          </div>
        </Reveal>
        {filtered.length === 0 ? (
          <p className="empty-state" role="status">{projects.length ? 'Aucun projet ne correspond à votre recherche.' : 'Les projets seront bientôt présentés ici.'}</p>
        ) : (
          <div className="grid grid-3 project-grid">
            {filtered.map((project, index) => (
              <Reveal key={project.id}><ProjectCard project={project} index={index} /></Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
