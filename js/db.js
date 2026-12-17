// Utilitaire Promise léger autour d'IndexedDB

export function req(demande) {
  return new Promise((resolve, reject) => {
    demande.onsuccess = () => resolve(demande.result);
    demande.onerror = () => reject(demande.error);
  });
}

export function fin(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function ouvrirBase(nom, version, miseAJour) {
  return new Promise((resolve, reject) => {
    const demande = indexedDB.open(nom, version);
    demande.onupgradeneeded = (ev) => {
      miseAJour(demande.result, ev.oldVersion, demande.transaction);
    };
    demande.onsuccess = () => resolve(demande.result);
    demande.onerror = () => reject(demande.error);
    demande.onblocked = () => reject(new Error('Ouverture IndexedDB bloquée.'));
  });
}

export async function lire(db, magasin, cle) {
  const tx = db.transaction(magasin, 'readonly');
  return req(tx.objectStore(magasin).get(cle));
}

export async function lireTout(db, magasin) {
  const tx = db.transaction(magasin, 'readonly');
  return req(tx.objectStore(magasin).getAll());
}

export async function ecrire(db, magasin, valeur, cle) {
  const tx = db.transaction(magasin, 'readwrite');
  const store = tx.objectStore(magasin);
  const res = cle !== undefined ? await req(store.put(valeur, cle)) : await req(store.put(valeur));
  await fin(tx);
  return res;
}

export async function effacer(db, magasin, cle) {
  const tx = db.transaction(magasin, 'readwrite');
  tx.objectStore(magasin).delete(cle);
  await fin(tx);
}

export async function compter(db, magasin) {
  const tx = db.transaction(magasin, 'readonly');
  return req(tx.objectStore(magasin).count());
}

export async function parIndex(db, magasin, indexNom, cle) {
  const tx = db.transaction(magasin, 'readonly');
  return req(tx.objectStore(magasin).index(indexNom).getAll(cle));
}

export async function importer(db, magasin, elements) {
  const tx = db.transaction(magasin, 'readwrite');
  const store = tx.objectStore(magasin);
  for (const el of elements) {
    store.put(el);
  }
  await fin(tx);
}
