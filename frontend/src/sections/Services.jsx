import Reveal from '../components/Reveal.jsx';

function ServiceIcon({ type }) {
  const paths = {
    code: <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
    database: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  };
  return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[type] || paths.code}</svg>;
}

export default function Services({ services }) {
  return (
    <section id="services" className="section">
      <div className="container">
        <Reveal>
          <span className="eyebrow">03 / Services</span>
          <h2 className="section-title">De l’idée à la <span>réalisation.</span></h2>
          <p className="section-sub">Des solutions web sur mesure, pensées pour vos besoins et conçues pour durer.</p>
        </Reveal>
        {services.length ? <div className="grid grid-3 service-grid">
          {services.map((service, index) => (
            <Reveal key={service.id}>
              <article className="card service-card">
                <div className="service-card-top"><div className="service-icon"><ServiceIcon type={service.icon} /></div><span>{String(index + 1).padStart(2, '0')}</span></div>
                <h3>{service.title}</h3><p>{service.description}</p>
              </article>
            </Reveal>
          ))}
        </div> : <p className="empty-state">Les services seront bientôt présentés ici.</p>}
      </div>
    </section>
  );
}
