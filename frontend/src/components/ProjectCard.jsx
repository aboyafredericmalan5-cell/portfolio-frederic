import { mediaUrl } from '../services/api.js';

export default function ProjectCard({ project, index = 0 }) {
  const techs = (project.tech_stack || '').split(',').map((t) => t.trim()).filter(Boolean);
  return (
    <article className="card project-card">
      <div className="project-cover">
        {project.image_url ? (
          <img src={mediaUrl(project.image_url)} alt="" loading="lazy" />
        ) : (
          <div className="project-placeholder" aria-hidden="true"><span>&lt;/&gt;</span><i /><i /><i /></div>
        )}
        <span className="project-index">{String(index + 1).padStart(2, '0')} / PROJET</span>
      </div>
      <div className="project-body">
        <div className="project-card-heading"><h3>{project.title}</h3>{project.featured && <span className="featured-tag">À la une</span>}</div>
        <p>{project.description}</p>
        {techs.length > 0 && <div className="tech">{techs.map((t) => <span key={t}>{t}</span>)}</div>}
        {(project.demo_url || project.repo_url) && (
          <div className="project-links">
            {project.demo_url && project.demo_url !== '#' && <a href={project.demo_url} target="_blank" rel="noreferrer">Voir la démo ↗</a>}
            {project.repo_url && project.repo_url !== '#' && <a href={project.repo_url} target="_blank" rel="noreferrer">Code source ↗</a>}
          </div>
        )}
      </div>
    </article>
  );
}
