// La même source sert au premier remplissage de la base et au mode hors ligne.
import content from '../content/portfolio.json';

const withIds = (items) => items.map((item, index) => ({ ...item, id: index + 1 }));

export const fallbackProfile = content.profile;
export const fallbackSkills = withIds(content.skills);
export const fallbackProjects = withIds(content.projects);
export const fallbackServices = withIds(content.services);
export const fallbackEducation = withIds(content.education);
export const legalHost = content.legal;
