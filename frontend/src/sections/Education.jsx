import Reveal from '../components/Reveal.jsx';

export default function Education({ education }) {
  return (
    <section id="formation" className="section">
      <div className="container">
        <Reveal>
          <span className="eyebrow">05 / Formation</span>
          <h2 className="section-title">Apprendre, toujours <span>avancer.</span></h2>
          <p className="section-sub">Un parcours construit autour de la curiosité et de la pratique.</p>
        </Reveal>
        {education.length ? <div className="timeline">
          {education.map((e) => (
            <Reveal key={e.id}>
              <div className="timeline-item">
                <div className="timeline-years">
                  {e.start_year || e.end_year ? `${e.start_year || '…'} — ${e.end_year || 'Présent'}` : 'Dates non renseignées'}
                </div>
                <h3 style={{ margin: '4px 0' }}>{e.degree}</h3>
                <div style={{ color: 'var(--text-soft)' }}>{e.school}</div>
                {e.description && <p style={{ color: 'var(--text-soft)' }}>{e.description}</p>}
              </div>
            </Reveal>
          ))}
        </div> : <p className="empty-state">Les formations seront bientôt présentées ici.</p>}
      </div>
    </section>
  );
}
