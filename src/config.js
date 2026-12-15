const env = import.meta.env;
export const TIANDITU_KEY = env.VITE_TIANDITU_KEY || '';
export const GITHUB_REPO = env.VITE_GITHUB_REPO || '';
export const GITHUB_BRANCH = env.VITE_GITHUB_BRANCH || 'main';
// collections stored as JSON in the repo (public/data/<name>.json)
export const COLLECTIONS = ['places', 'relics', 'characters', 'works', 'quiz'];
