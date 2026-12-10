import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { getProfile } from '../services/api.js';
import { fallbackProfile, legalHost } from '../services/fallbackData.js';

export default function LegalPage({ type, theme, onToggleTheme }) {
  const [profile, setProfile] = useState(fallbackProfile);
  const privacy = type === 'privacy';
  const title = privacy ? 'Politique de confidentialité' : 'Mentions légales';
  useEffect(() => {
    let mounted = true;
    getProfile().then((value) => { if (mounted) setProfile(value); }).catch(() => {});
    const previous = document.title;
    document.title = `${title} — MALAN ABOYA FRÉDÉRIC`;
    window.scrollTo(0, 0);
    return () => { mounted = false; document.title = previous; };
  }, [title]);
  const hostUrl = legalHost?.host_website && /^https?:\/\//i.test(legalHost.host_website) ? legalHost.host_website : null;
  return (
    <>
      <header className="legal-header">
        <div className="container legal-header-inner">
          <Link className="legal-back" to="/">← Retour au portfolio</Link>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>
      <main className="container legal-page">
        <span className="eyebrow">Informations</span>
        <h1>{title}</h1>
        <p className="legal-intro">Les informations essentielles concernant ce site et vos données.</p>
        <div className="legal-copy">
          {privacy ? (
            <>
              <section>
                <h2>Responsable du site</h2>
                <p>{profile.full_name} peut être contacté à <a href={`mailto:${profile.email}`}>{profile.email}</a>.</p>
              </section>
              <section>
                <h2>Données recueillies</h2>
                <p>Le formulaire de contact enregistre votre nom, votre adresse email, l’objet éventuel et le contenu de votre message, ainsi que sa date. Ces informations servent à traiter votre demande et à vous répondre.</p>
                <p>Des données techniques, notamment l’adresse IP, peuvent être utilisées pour limiter les abus et apparaître dans les journaux de sécurité de l’hébergement.</p>
              </section>
              <section>
                <h2>Destinataires et conservation</h2>
                <p>Les messages sont stockés dans la base du site ; si les notifications sont configurées, une copie est transmise par le service de messagerie choisi. Le site n’intègre pas de service publicitaire ou de mesure d’audience dans sa configuration fournie.</p>
                <p>Les messages sont conservés jusqu’à leur suppression par l’éditeur. Vous pouvez demander leur suppression en écrivant à l’adresse ci-dessus. Une durée et une procédure de conservation adaptées doivent être définies avant publication.</p>
              </section>
              <section>
                <h2>Vos droits</h2>
                <p>Selon la réglementation applicable, vous pouvez demander l’accès, la rectification ou la suppression de vos données, ou vous opposer à certains traitements, en contactant l’éditeur.</p>
              </section>
              <section>
                <h2>Stockage dans votre navigateur</h2>
                <p>Le choix du thème clair ou sombre est mémorisé localement dans votre navigateur. Aucun traceur publicitaire n’est intégré au projet fourni.</p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2>Éditeur du site</h2>
                <p>{profile.full_name}<br />Contact : <a href={`mailto:${profile.email}`}>{profile.email}</a>{profile.location && <><br />{profile.location}</>}</p>
              </section>
              <section>
                <h2>Hébergement</h2>
                {legalHost?.host_name ? (
                  <p>{legalHost.host_name}{legalHost.host_address && <><br />{legalHost.host_address}</>}{hostUrl && <><br /><a href={hostUrl} target="_blank" rel="noreferrer">Site de l’hébergeur ↗</a></>}</p>
                ) : <p>Les coordonnées de l’hébergeur doivent être renseignées avant la mise en ligne.</p>}
              </section>
              <section>
                <h2>Contenu du site</h2>
                <p>Les textes, visuels et autres contenus sont soumis aux droits applicables à leurs auteurs. Toute réutilisation doit respecter ces droits.</p>
              </section>
              <section>
                <h2>Données personnelles</h2>
                <p>Les informations relatives au formulaire de contact figurent dans la <Link to="/confidentialite">politique de confidentialité</Link>.</p>
              </section>
            </>
          )}
        </div>
        <p className="legal-notice">Ces informations constituent une base à compléter et à vérifier selon votre situation et la réglementation applicable avant publication.</p>
      </main>
      <Footer profile={profile} />
    </>
  );
}
