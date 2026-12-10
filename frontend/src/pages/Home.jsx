import { useEffect, useState } from 'react';
import BackToTop from '../components/BackToTop.jsx';
import Footer from '../components/Footer.jsx';
import Navbar from '../components/Navbar.jsx';
import About from '../sections/About.jsx';
import Contact from '../sections/Contact.jsx';
import Education from '../sections/Education.jsx';
import Hero from '../sections/Hero.jsx';
import Projects from '../sections/Projects.jsx';
import Services from '../sections/Services.jsx';
import Skills from '../sections/Skills.jsx';
import { getEducation, getProfile, getProjects, getServices, getSkills } from '../services/api.js';
import { fallbackEducation, fallbackProfile, fallbackProjects, fallbackServices, fallbackSkills } from '../services/fallbackData.js';

export default function Home({ theme, onToggleTheme }) {
  const [data, setData] = useState({ profile: null, skills: [], projects: [], services: [], education: [] });
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [profile, skills, projects, services, education] = await Promise.all([
          getProfile(), getSkills(), getProjects(), getServices(), getEducation(),
        ]);
        if (mounted) setData({ profile, skills, projects, services, education });
      } catch {
        // Une copie du contenu reste accessible si l'API est indisponible.
        if (mounted) {
          setData({ profile: fallbackProfile, skills: fallbackSkills, projects: fallbackProjects,
            services: fallbackServices, education: fallbackEducation });
          const staticHost = window.location.hostname.endsWith('github.io');
          setOffline(!staticHost);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const { profile, skills, projects, services, education } = data;

  useEffect(() => {
    if (!profile?.full_name) return undefined;
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const previousDescription = description?.getAttribute('content');
    document.title = `Portfolio — ${profile.full_name}`;
    description?.setAttribute('content', `Portfolio de ${profile.full_name} : projets, compétences, formations et contact.`);
    return () => {
      document.title = previousTitle;
      if (description && previousDescription !== null) description.setAttribute('content', previousDescription);
    };
  }, [profile?.full_name]);

  const stats = { projects: projects.length, skills: skills.length, services: services.length };
  return (
    <>
      <Navbar theme={theme} onToggleTheme={onToggleTheme} />
      {offline && (
        <div className="offline-banner" role="status">
          L’API est indisponible : une copie locale du contenu est affichée. Le formulaire de contact nécessite le serveur.
        </div>
      )}
      <main aria-busy={loading}>
        <Hero profile={profile} stats={stats} skills={skills} education={education} />
        <About profile={profile} />
        <Skills skills={skills} />
        <Services services={services} />
        <Projects projects={projects} />
        <Education education={education} />
        <Contact profile={profile} />
      </main>
      <Footer profile={profile} />
      <BackToTop />
    </>
  );
}
