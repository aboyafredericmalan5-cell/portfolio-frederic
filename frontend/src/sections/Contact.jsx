import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendMessage } from '../services/api.js';
import Reveal from '../components/Reveal.jsx';

function ContactIcon({ kind }) {
  const paths = {
    email: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    location: <><path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <path d="M6.8 3.8 9.3 7 7.8 9.3a14 14 0 0 0 6.9 6.9l2.3-1.5 3.2 2.5-.8 2.7c-.2.7-.9 1.1-1.6 1C9.7 19.7 4.3 14.3 3.1 6.2c-.1-.7.3-1.4 1-1.6l2.7-.8Z" />,
  };
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}

export default function Contact({ profile }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', body: '' });
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function onSubmit(event) {
    event.preventDefault();
    const isStaticHost = window.location.hostname.endsWith('github.io');
    if (isStaticHost) {
      const recipient = profile?.email || 'aboyafredericmalan5@gmail.com';
      const subject = form.subject || 'Demande depuis le portfolio';
      const body = `Nom : ${form.name}\nEmail : ${form.email}\n\n${form.body}`;
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus({ type: 'success', text: 'Votre application de messagerie va s’ouvrir pour envoyer le message.' });
      return;
    }
    setSending(true);
    setStatus(null);
    try {
      const response = await sendMessage(form);
      setStatus({ type: response.notification_sent ? 'success' : 'warning', text: response.message });
      setForm({ name: '', email: '', subject: '', body: '' });
    } catch (error) {
      setStatus({
        type: 'error',
        text: `${error.message || 'Envoi impossible pour le moment.'} Vous pouvez aussi écrire directement à ${profile?.email || 'aboyafredericmalan5@gmail.com'}.`,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="contact" className="section" style={{ background: 'var(--bg-soft)' }}>
      <div className="container">
        <Reveal>
          <span className="eyebrow">06 / Contact</span>
          <h2 className="section-title">Un projet en tête ? <span>Parlons-en.</span></h2>
          <p className="section-sub">Une idée, une question ou une collaboration ? Je serais ravi d’en discuter avec vous.</p>
        </Reveal>
        <div className="grid grid-2">
          <Reveal>
            <div className="card contact-card">
              <h3>Coordonnées</h3>
              <div className="contact-details">
                {profile?.email && <div className="contact-detail"><span className="contact-icon"><ContactIcon kind="email" /></span><div><span>Email</span><a href={`mailto:${profile.email}`}>{profile.email}</a></div></div>}
                {profile?.location && <div className="contact-detail"><span className="contact-icon"><ContactIcon kind="location" /></span><div><span>Localisation</span><strong>{profile.location}</strong></div></div>}
                {profile?.phone && <div className="contact-detail"><span className="contact-icon"><ContactIcon kind="phone" /></span><div><span>Téléphone</span><a href={`tel:${profile.phone.replace(/\s+/g, '')}`}>{profile.phone}</a></div></div>}
              </div>
              <div className="socials" style={{ marginTop: 18 }}>
                {profile?.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer" aria-label="GitHub">GH</a>}
                {profile?.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer" aria-label="LinkedIn">in</a>}
                {profile?.twitter_url && <a href={profile.twitter_url} target="_blank" rel="noreferrer" aria-label="Twitter / X">𝕏</a>}
              </div>
            </div>
          </Reveal>
          <Reveal>
            <form className="card" style={{ padding: 26 }} onSubmit={onSubmit}>
              {status && <div className={`alert alert-${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>{status.text}</div>}
              <div className="field">
                <label htmlFor="name">Nom *</label>
                <input id="name" autoComplete="name" maxLength={150} required value={form.name} onChange={set('name')} placeholder="Votre nom" />
              </div>
              <div className="field">
                <label htmlFor="email">Email *</label>
                <input id="email" type="email" autoComplete="email" maxLength={255} required value={form.email} onChange={set('email')} placeholder="vous@exemple.com" />
              </div>
              <div className="field">
                <label htmlFor="subject">Objet</label>
                <input id="subject" maxLength={200} value={form.subject} onChange={set('subject')} placeholder="Objet du message" />
              </div>
              <div className="field">
                <label htmlFor="body">Message *</label>
                <textarea id="body" maxLength={10000} required rows={5} value={form.body} onChange={set('body')} placeholder="Votre message..." />
              </div>
              <p className="contact-privacy">Vos données servent à répondre à votre demande. <Link to="/confidentialite">Politique de confidentialité</Link>.</p>
              <button className="btn btn-primary" type="submit" disabled={sending}>
                {sending ? 'Envoi...' : 'Envoyer le message'}
              </button>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
