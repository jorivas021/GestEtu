// Logique métier pure (aucun accès au DOM)

export const FILIERES = {
  GL: 'Génie logiciel',
  RT: 'Réseaux et télécoms',
  IG: 'Informatique de gestion',
};

export const MATIERES = [
  { code: 'PWA', libelle: 'Applications web progressives', coef: 4 },
  { code: 'BDD', libelle: 'Bases de données', coef: 3 },
  { code: 'ALG', libelle: 'Algorithmique', coef: 3 },
  { code: 'ANG', libelle: 'Anglais technique', coef: 2 },
];

const REGEX_MATRICULE = /^[A-Z]{2}\d-\d{3}$/;
const REGEX_TELEPHONE = /^(\+242)?0[4-6]\d{7}$/;

function normaliser(texte) {
  return String(texte ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function valider(e) {
  const erreurs = [];
  const matricule = String(e?.matricule ?? '').trim();
  const nom = String(e?.nom ?? '').trim();
  const prenom = String(e?.prenom ?? '').trim();
  const filiere = String(e?.filiere ?? '').trim();
  const telephone = String(e?.telephone ?? '').replace(/\s+/g, '');

  if (!REGEX_MATRICULE.test(matricule)) {
    erreurs.push('Le matricule doit suivre le format XX0-000 (ex. GL3-005).');
  }
  if (!nom) {
    erreurs.push('Le nom est obligatoire.');
  }
  if (!prenom) {
    erreurs.push('Le prénom est obligatoire.');
  }
  if (!(filiere in FILIERES)) {
    erreurs.push('Veuillez choisir une filière valide.');
  }
  if (telephone && !REGEX_TELEPHONE.test(telephone)) {
    erreurs.push('Téléphone invalide (ex. 06 512 3456 ou +242 06 512 3456).');
  }
  return erreurs;
}

export function rechercher(etudiants, texte, filiere = '') {
  const cible = normaliser(texte.trim());
  return etudiants.filter((e) => {
    if (filiere && e.filiere !== filiere) return false;
    if (!cible) return true;
    const chaine = normaliser(`${e.matricule} ${e.nom} ${e.prenom}`);
    return chaine.includes(cible);
  });
}

export function trier(etudiants) {
  return [...etudiants].sort((a, b) => {
    const compNom = a.nom.localeCompare(b.nom, 'fr');
    if (compNom !== 0) return compNom;
    return a.prenom.localeCompare(b.prenom, 'fr');
  });
}

export function moyenne(notes) {
  let somme = 0;
  let totalCoef = 0;
  for (const n of notes) {
    const mat = MATIERES.find((m) => m.code === n.matiere);
    if (!mat || typeof n.note !== 'number' || Number.isNaN(n.note)) continue;
    somme += n.note * mat.coef;
    totalCoef += mat.coef;
  }
  if (totalCoef === 0) return null;
  return Math.round((somme / totalCoef) * 100) / 100;
}

export function statistiques(etudiants, notes) {
  const parFiliere = {};
  for (const code of Object.keys(FILIERES)) {
    parFiliere[code] = { effectif: 0, moyenne: null };
  }

  for (const code of Object.keys(FILIERES)) {
    const groupe = etudiants.filter((e) => e.filiere === code);
    parFiliere[code].effectif = groupe.length;

    const moyennesNotes = [];
    for (const e of groupe) {
      const notesEtu = notes.filter((n) => n.matricule === e.matricule);
      const m = moyenne(notesEtu);
      if (m !== null) moyennesNotes.push(m);
    }

    if (moyennesNotes.length > 0) {
      const total = moyennesNotes.reduce((acc, v) => acc + v, 0);
      parFiliere[code].moyenne = Math.round((total / moyennesNotes.length) * 100) / 100;
    }
  }

  return parFiliere;
}
