// L'API Flask est en lecture publique, sauf le formulaire de contact.
// Vite relaie les requêtes ; en production le proxy sert la même origine.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export function mediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/images/')) {
    return `${import.meta.env.BASE_URL.replace(/\/+$/, '')}${url}`;
  }
  if (url.startsWith('/uploads/') && /^https?:\/\//i.test(BASE)) {
    return `${new URL(BASE).origin}${url}`;
  }
  return url;
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Connexion à l'API impossible. Veuillez réessayer.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Erreur de l'API (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const getProfile = () => request('/profile');
export const getSkills = () => request('/skills');
export const getProjects = () => request('/projects');
export const getServices = () => request('/services');
export const getEducation = () => request('/education');
export const sendMessage = (payload) => request('/messages', { method: 'POST', body: payload });
