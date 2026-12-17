import test from 'node:test';
import assert from 'node:assert/strict';
import { valider, rechercher, trier, moyenne, statistiques } from '../js/etudiants.js';

const jeu = [
  { matricule: 'GL3-001', nom: 'MOUKOKO', prenom: 'Grâce', filiere: 'GL', telephone: '06 512 3456' },
  { matricule: 'GL3-002', nom: 'NGOMA', prenom: 'Christ', filiere: 'GL', telephone: '05 523 4567' },
  { matricule: 'RT3-001', nom: 'MASSAMBA', prenom: 'Prince', filiere: 'RT', telephone: '06 845 1122' },
];

test('valider accepte un étudiant conforme', () => {
  const erreurs = valider({
    matricule: 'GL3-005',
    nom: 'NKOUKA',
    prenom: 'Josué',
    filiere: 'GL',
    telephone: '+242 06 512 3456',
  });
  assert.deepEqual(erreurs, []);
});

test('valider rejette un matricule et un téléphone invalides', () => {
  const erreurs = valider({
    matricule: '123',
    nom: '',
    prenom: 'Test',
    filiere: 'XX',
    telephone: '01234',
  });
  assert.equal(erreurs.length, 4);
});

test('rechercher ignore les accents et la casse', () => {
  const res = rechercher(jeu, 'grace', 'GL');
  assert.equal(res.length, 1);
  assert.equal(res[0].matricule, 'GL3-001');
});

test('trier classe par nom puis prénom en français', () => {
  const res = trier(jeu);
  assert.deepEqual(
    res.map((e) => e.matricule),
    ['RT3-001', 'GL3-001', 'GL3-002'],
  );
});

test('moyenne calcule la moyenne pondérée ou null sans notes', () => {
  assert.equal(moyenne([]), null);
  const notes = [
    { matricule: 'GL3-001', matiere: 'PWA', note: 15 },
    { matricule: 'GL3-001', matiere: 'BDD', note: 12 },
    { matricule: 'GL3-001', matiere: 'ALG', note: 11 },
    { matricule: 'GL3-001', matiere: 'ANG', note: 14 },
  ];
  assert.equal(moyenne(notes), 13.08);
});

test('statistiques agrège effectifs et moyennes par filière', () => {
  const notes = [
    { matricule: 'GL3-001', matiere: 'PWA', note: 16 },
    { matricule: 'RT3-001', matiere: 'BDD', note: 12 },
  ];
  const stats = statistiques(jeu, notes);
  assert.equal(stats.GL.effectif, 2);
  assert.equal(stats.GL.moyenne, 16);
  assert.equal(stats.RT.effectif, 1);
  assert.equal(stats.RT.moyenne, 12);
  assert.equal(stats.IG.effectif, 0);
  assert.equal(stats.IG.moyenne, null);
});
