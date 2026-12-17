// Couche de persistance IndexedDB (base gestetu, version 4)
import {
  ouvrirBase,
  req,
  fin,
  lire,
  lireTout,
  ecrire,
  effacer,
  compter,
  parIndex,
  importer,
} from './db.js';

const NOM_BASE = 'gestetu';
const VERSION = 4;
const CLE_ANCIENNE = 'gestetu-etudiants';

let promesseDb = null;

function db() {
  if (!promesseDb) {
    promesseDb = ouvrirBase(NOM_BASE, VERSION, (base, ancienne, tx) => {
      if (ancienne < 1) {
        const etudiants = base.createObjectStore('etudiants', { keyPath: 'matricule' });
        etudiants.createIndex('par_filiere', 'filiere');
        etudiants.createIndex('par_nom', 'nom');
      }
      if (ancienne < 2) {
        const notes = base.createObjectStore('notes', { keyPath: ['matricule', 'matiere'] });
        notes.createIndex('par_etudiant', 'matricule');
      }
      if (ancienne < 3) {
        const file = base.createObjectStore('file_attente', { keyPath: 'num', autoIncrement: true });
        if (ancienne >= 1) {
          const storeEtu = tx.objectStore('etudiants');
          const cur = storeEtu.openCursor();
          cur.onsuccess = () => {
            const c = cur.result;
            if (!c) return;
            file.add({ action: 'enregistrer', donnee: c.value });
            c.continue();
          };
        }
      }
      if (ancienne < 4) {
        base.createObjectStore('photos');
      }
    });
  }
  return promesseDb;
}

export async function initialiser() {
  const base = await db();
  const nb = await compter(base, 'etudiants');
  if (nb > 0) return;

  const brut = localStorage.getItem(CLE_ANCIENNE);
  let donnees = null;

  if (brut) {
    try {
      const parsed = JSON.parse(brut);
      if (Array.isArray(parsed) && parsed.length > 0) {
        donnees = parsed;
      }
    } catch {
      donnees = null;
    }
  }

  if (!donnees) {
    const rep = await fetch('donnees.json');
    if (!rep.ok) throw new Error('Impossible de charger donnees.json.');
    donnees = await rep.json();
  }

  await importer(base, 'etudiants', donnees);
  if (brut) {
    localStorage.removeItem(CLE_ANCIENNE);
  }
}

export async function tous() {
  const base = await db();
  return lireTout(base, 'etudiants');
}

export async function enregistrer(etudiant) {
  const base = await db();
  const tx = base.transaction(['etudiants', 'file_attente'], 'readwrite');
  tx.objectStore('etudiants').put(etudiant);
  tx.objectStore('file_attente').add({ action: 'enregistrer', donnee: etudiant });
  await fin(tx);
}

export async function notesDe(matricule) {
  const base = await db();
  return parIndex(base, 'notes', 'par_etudiant', matricule);
}

export async function toutesLesNotes() {
  const base = await db();
  return lireTout(base, 'notes');
}

export async function enregistrerNote(matricule, matiere, note) {
  const base = await db();
  await ecrire(base, 'notes', { matricule, matiere, note });
}

export async function operationsEnAttente() {
  const base = await db();
  return lireTout(base, 'file_attente');
}

export async function retirerOperation(num) {
  const base = await db();
  await effacer(base, 'file_attente', num);
}

export async function remplacerEtudiants(liste) {
  const base = await db();
  const tx = base.transaction('etudiants', 'readwrite');
  const store = tx.objectStore('etudiants');
  store.clear();
  for (const e of liste) {
    store.put(e);
  }
  await fin(tx);
}

export async function supprimer(matricule) {
  const base = await db();
  const tx = base.transaction(['etudiants', 'notes', 'file_attente', 'photos'], 'readwrite');
  tx.objectStore('etudiants').delete(matricule);
  tx.objectStore('photos').delete(matricule);
  tx.objectStore('file_attente').add({ action: 'supprimer', matricule });

  const idx = tx.objectStore('notes').index('par_etudiant');
  const cles = await req(idx.getAllKeys(matricule));
  const storeNotes = tx.objectStore('notes');
  for (const cle of cles) {
    storeNotes.delete(cle);
  }
  await fin(tx);
}

export async function exporter() {
  const base = await db();
  const [etudiants, notes] = await Promise.all([
    lireTout(base, 'etudiants'),
    lireTout(base, 'notes'),
  ]);
  return { etudiants, notes };
}

export async function importerTout(donnees) {
  const base = await db();
  const etudiants = Array.isArray(donnees?.etudiants) ? donnees.etudiants : [];
  const notes = Array.isArray(donnees?.notes) ? donnees.notes : [];
  if (etudiants.length > 0) await importer(base, 'etudiants', etudiants);
  if (notes.length > 0) await importer(base, 'notes', notes);
}

export async function photoDe(matricule) {
  const base = await db();
  return (await lire(base, 'photos', matricule)) ?? null;
}

export async function enregistrerPhoto(matricule, blob) {
  const base = await db();
  await ecrire(base, 'photos', blob, matricule);
}
