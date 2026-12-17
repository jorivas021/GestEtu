// Synchronisation de la file d'attente IndexedDB avec l'API locale
import { API } from './config.js';
import {
  operationsEnAttente,
  retirerOperation,
  remplacerEtudiants,
} from './stockage.js';

export async function synchroniser() {
  if (!API) return false;
  if (!navigator.onLine) return false;

  const ops = await operationsEnAttente();

  for (const op of ops) {
    if (op.action === 'supprimer') {
      const rep = await fetch(`${API}/${encodeURIComponent(op.matricule)}`, {
        method: 'DELETE',
      });
      if (!rep.ok && rep.status !== 404) {
        throw new Error(`Erreur suppression serveur (${rep.status}).`);
      }
      await retirerOperation(op.num);
    } else if (op.action === 'enregistrer') {
      const charge = { id: op.donnee.matricule, ...op.donnee };
      let rep = await fetch(`${API}/${encodeURIComponent(op.donnee.matricule)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(charge),
      });
      if (rep.status === 404) {
        rep = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(charge),
        });
      }
      if (!rep.ok) {
        throw new Error(`Erreur enregistrement serveur (${rep.status}).`);
      }
      await retirerOperation(op.num);
    }
  }

  const repListe = await fetch(API);
  if (!repListe.ok) {
    throw new Error(`Impossible de récupérer la liste (${repListe.status}).`);
  }
  const distants = await repListe.json();
  const propres = distants.map(({ matricule, nom, prenom, filiere, telephone }) => ({
    matricule,
    nom,
    prenom,
    filiere,
    telephone: telephone ?? '',
  }));
  await remplacerEtudiants(propres);
  return true;
}
