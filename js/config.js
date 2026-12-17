// Configuration de l'API locale (json-server en développement uniquement)
export const API = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:3001/etudiants'
  : '';
