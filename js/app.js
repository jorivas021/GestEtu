// Point d'entrée principal de GestÉtu
import {
  FILIERES,
  MATIERES,
  valider,
  rechercher,
  trier,
  moyenne,
  statistiques,
} from './etudiants.js';
import {
  initialiser,
  tous,
  enregistrer,
  supprimer,
  notesDe,
  toutesLesNotes,
  enregistrerNote,
  exporter,
  importerTout,
  photoDe,
  enregistrerPhoto,
} from './stockage.js';
import { API } from './config.js';
import { synchroniser } from './sync.js';
import { reduirePhoto, partager, notifier, vibrer } from './natif.js';
import { demarrerRouteur } from './routeur.js';

const formatNote = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatHeure = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
});

let etudiants = [];
let etudiantActif = null;
let urlPhotoActive = null;
let promptInstallation = null;

// Sélecteurs DOM
const elCompteur = document.getElementById('compteur');
const elReseau = document.getElementById('reseau');
const elMessage = document.getElementById('message');
const elInstaller = document.getElementById('installer');
const elExporter = document.getElementById('exporter');
const elImporter = document.getElementById('importer');
const elActiverNotif = document.getElementById('activer-notif');
const elMaj = document.getElementById('maj');
const elRecherche = document.getElementById('recherche');
const elFiltreFiliere = document.getElementById('filtre-filiere');
const elListe = document.getElementById('liste');
const elFormulaire = document.getElementById('formulaire');
const elSelectFiliere = document.getElementById('filiere');
const elErreur = document.getElementById('erreur');
const elStats = document.getElementById('stats');
const elFiche = document.getElementById('fiche');
const elFichePhoto = document.getElementById('fiche-photo');
const elFicheTitre = document.getElementById('fiche-titre');
const elFicheInfos = document.getElementById('fiche-infos');
const elFicheNotes = document.getElementById('fiche-notes');
const elFicheMoyenne = document.getElementById('fiche-moyenne');
const elFormNote = document.getElementById('form-note');
const elNoteMatiere = document.getElementById('note-matiere');
const elNoteValeur = document.getElementById('note-valeur');
const elPhoto = document.getElementById('photo');
const elPartager = document.getElementById('partager');
const elFermerFiche = document.getElementById('fermer-fiche');

function afficherMessage(texte) {
  elMessage.textContent = texte;
}

function remplirSelects() {
  for (const [code, libelle] of Object.entries(FILIERES)) {
    const optFiltre = document.createElement('option');
    optFiltre.value = code;
    optFiltre.textContent = `${code} – ${libelle}`;
    elFiltreFiliere.append(optFiltre);

    const optForm = document.createElement('option');
    optForm.value = code;
    optForm.textContent = `${code} – ${libelle}`;
    elSelectFiliere.append(optForm);
  }

  for (const m of MATIERES) {
    const opt = document.createElement('option');
    opt.value = m.code;
    opt.textContent = `${m.code} – ${m.libelle} (coef. ${m.coef})`;
    elNoteMatiere.append(opt);
  }
}

function afficherListe() {
  const filtres = trier(rechercher(etudiants, elRecherche.value, elFiltreFiliere.value));
  elCompteur.textContent = `${filtres.length} étudiant${filtres.length > 1 ? 's' : ''}`;
  elListe.textContent = '';

  if (filtres.length === 0) {
    const vide = document.createElement('li');
    vide.textContent = 'Aucun étudiant ne correspond à votre recherche.';
    elListe.append(vide);
    return;
  }

  for (const e of filtres) {
    const li = document.createElement('li');

    const entete = document.createElement('div');
    entete.className = 'carte-entete';

    const mat = document.createElement('span');
    mat.className = 'matricule';
    mat.textContent = e.matricule;

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = e.filiere;
    entete.append(mat, badge);

    const nom = document.createElement('div');
    nom.className = 'nom-etudiant';
    nom.textContent = `${e.nom} ${e.prenom}`;

    const tel = document.createElement('div');
    tel.className = 'telephone';
    tel.textContent = e.telephone || 'Aucun téléphone';

    const actions = document.createElement('div');
    actions.className = 'carte-actions';

    const btnVoir = document.createElement('button');
    btnVoir.type = 'button';
    btnVoir.textContent = 'Fiche';
    btnVoir.addEventListener('click', () => ouvrirFiche(e));

    const btnSuppr = document.createElement('button');
    btnSuppr.type = 'button';
    btnSuppr.className = 'danger';
    btnSuppr.textContent = 'Supprimer';
    btnSuppr.addEventListener('click', async () => {
      await supprimer(e.matricule);
      etudiants = await tous();
      afficherListe();
      afficherMessage(`Étudiant ${e.matricule} supprimé.`);
      vibrer(60);
      lancerSynchro();
    });

    actions.append(btnVoir, btnSuppr);
    li.append(entete, nom, tel, actions);
    elListe.append(li);
  }
}

async function ouvrirFiche(e) {
  etudiantActif = e;
  elFicheTitre.textContent = `${e.nom} ${e.prenom}`;
  elFicheInfos.textContent = `${e.matricule} • ${FILIERES[e.filiere] ?? e.filiere}${e.telephone ? ' • ' + e.telephone : ''}`;

  if (urlPhotoActive) {
    URL.revokeObjectURL(urlPhotoActive);
    urlPhotoActive = null;
  }
  const blob = await photoDe(e.matricule);
  if (blob) {
    urlPhotoActive = URL.createObjectURL(blob);
    elFichePhoto.src = urlPhotoActive;
    elFichePhoto.alt = `Photo de ${e.prenom} ${e.nom}`;
    elFichePhoto.hidden = false;
  } else {
    elFichePhoto.removeAttribute('src');
    elFichePhoto.hidden = true;
  }

  await majNotesFiche(e.matricule);
  if (!elFiche.open) elFiche.showModal();
}

async function majNotesFiche(matricule) {
  const notes = await notesDe(matricule);
  elFicheNotes.textContent = '';

  for (const m of MATIERES) {
    const tr = document.createElement('tr');
    const tdNom = document.createElement('td');
    tdNom.textContent = `${m.code} – ${m.libelle}`;
    const tdCoef = document.createElement('td');
    tdCoef.textContent = String(m.coef);
    const tdNote = document.createElement('td');
    const trouvee = notes.find((n) => n.matiere === m.code);
    tdNote.textContent = trouvee ? formatNote.format(trouvee.note) : '–';
    tr.append(tdNom, tdCoef, tdNote);
    elFicheNotes.append(tr);
  }

  const moy = moyenne(notes);
  elFicheMoyenne.textContent =
    moy === null ? 'Moyenne : aucune note enregistrée' : `Moyenne pondérée : ${formatNote.format(moy)} / 20`;
}

async function afficherStats() {
  const notes = await toutesLesNotes();
  const bilan = statistiques(etudiants, notes);
  elStats.textContent = '';

  for (const [code, libelle] of Object.entries(FILIERES)) {
    const info = bilan[code];
    const li = document.createElement('li');

    const titre = document.createElement('div');
    titre.className = 'nom-etudiant';
    titre.textContent = `${code} – ${libelle}`;

    const eff = document.createElement('div');
    eff.textContent = `Effectif : ${info.effectif} étudiant${info.effectif > 1 ? 's' : ''}`;

    const moy = document.createElement('div');
    moy.textContent =
      info.moyenne === null
        ? 'Moyenne générale : –'
        : `Moyenne générale : ${formatNote.format(info.moyenne)} / 20`;

    li.append(titre, eff, moy);
    elStats.append(li);
  }
}

function majReseau() {
  if (navigator.onLine) {
    elReseau.textContent = 'En ligne';
    elReseau.classList.remove('ko');
  } else {
    elReseau.textContent = 'Hors ligne';
    elReseau.classList.add('ko');
  }
}

async function lancerSynchro() {
  if (!API || !navigator.onLine) return;
  try {
    const ok = await synchroniser();
    if (ok) {
      etudiants = await tous();
      afficherListe();
      afficherMessage(`Synchronisé à ${formatHeure.format(new Date())}.`);
    }
  } catch {
    afficherMessage('Serveur local indisponible — mode local actif.');
  }
}

function gererInstallation() {
  const estInstallee =
    window.matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone);
  elInstaller.hidden = true;
  if (estInstallee) {
    document.body.classList.add('installee');
  }

  window.addEventListener('beforeinstallprompt', (ev) => {
    if (document.body.classList.contains('installee')) return;
    ev.preventDefault();
    promptInstallation = ev;
    elInstaller.hidden = false;
  });

  elInstaller.addEventListener('click', async () => {
    if (!promptInstallation) return;
    promptInstallation.prompt();
    await promptInstallation.userChoice;
    promptInstallation = null;
    elInstaller.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    document.body.classList.add('installee');
    elInstaller.hidden = true;
    afficherMessage('GestÉtu est installée.');
  });
}

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  let enCoursDeRechargement = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (enCoursDeRechargement) return;
    enCoursDeRechargement = true;
    location.reload();
  });

  elMaj.hidden = true;

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });

      function proposerMaj(worker) {
        elMaj.hidden = false;
        const btn = elMaj.querySelector('button');
        btn.onclick = () => {
          elMaj.hidden = true;
          worker.postMessage('activer');
        };
      }

      if (reg.waiting && navigator.serviceWorker.controller) {
        proposerMaj(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const nouveau = reg.installing;
        if (!nouveau) return;
        nouveau.addEventListener('statechange', () => {
          if (nouveau.state === 'installed' && navigator.serviceWorker.controller) {
            proposerMaj(nouveau);
          }
        });
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update();
      });
    } catch {
      // Service Worker indisponible (ex. contexte non sécurisé)
    }
  });
}

function brancherEvenements() {
  elRecherche.addEventListener('input', afficherListe);
  elFiltreFiliere.addEventListener('change', afficherListe);

  elFormulaire.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const donnees = new FormData(elFormulaire);
    const nouvelEtudiant = {
      matricule: String(donnees.get('matricule') ?? '').trim().toUpperCase(),
      nom: String(donnees.get('nom') ?? '').trim().toUpperCase(),
      prenom: String(donnees.get('prenom') ?? '').trim(),
      filiere: String(donnees.get('filiere') ?? '').trim(),
      telephone: String(donnees.get('telephone') ?? '').trim(),
    };

    const erreurs = valider(nouvelEtudiant);
    if (erreurs.length > 0) {
      elErreur.textContent = erreurs.join(' ');
      return;
    }

    elErreur.textContent = '';
    await enregistrer(nouvelEtudiant);
    etudiants = await tous();
    elFormulaire.reset();
    afficherListe();
    afficherMessage(`Étudiant ${nouvelEtudiant.matricule} enregistré.`);
    vibrer();
    notifier(`Nouvel étudiant ajouté : ${nouvelEtudiant.prenom} ${nouvelEtudiant.nom}`);
    lancerSynchro();
    location.hash = '#/liste';
  });

  elFormNote.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!etudiantActif) return;
    const matiere = elNoteMatiere.value;
    const note = Number(elNoteValeur.value);
    if (Number.isNaN(note) || note < 0 || note > 20) return;
    await enregistrerNote(etudiantActif.matricule, matiere, note);
    elNoteValeur.value = '';
    await majNotesFiche(etudiantActif.matricule);
    afficherMessage(`Note enregistrée en ${matiere}.`);
    vibrer(50);
  });

  elPhoto.addEventListener('change', async () => {
    const fichier = elPhoto.files?.[0];
    if (!fichier || !etudiantActif) return;
    try {
      const reduite = await reduirePhoto(fichier);
      await enregistrerPhoto(etudiantActif.matricule, reduite);
      if (urlPhotoActive) URL.revokeObjectURL(urlPhotoActive);
      urlPhotoActive = URL.createObjectURL(reduite);
      elFichePhoto.src = urlPhotoActive;
      elFichePhoto.alt = `Photo de ${etudiantActif.prenom} ${etudiantActif.nom}`;
      elFichePhoto.hidden = false;
      afficherMessage('Photo enregistrée.');
    } catch {
      afficherMessage('Impossible de traiter cette photo.');
    }
    elPhoto.value = '';
  });

  elPartager.addEventListener('click', async () => {
    if (!etudiantActif) return;
    const notes = await notesDe(etudiantActif.matricule);
    const moy = moyenne(notes);
    const texte = `${etudiantActif.nom} ${etudiantActif.prenom} (${etudiantActif.matricule}, ${etudiantActif.filiere})${
      moy !== null ? ` – Moyenne : ${formatNote.format(moy)}/20` : ''
    }`;
    try {
      const mode = await partager(texte);
      if (mode === 'copie') afficherMessage('Fiche copiée dans le presse-papiers.');
    } catch {
      afficherMessage('Partage annulé.');
    }
  });

  elFermerFiche.addEventListener('click', () => elFiche.close());

  elExporter.addEventListener('click', async () => {
    const donnees = await exporter();
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gestetu-sauvegarde.json';
    a.click();
    URL.revokeObjectURL(url);
    afficherMessage('Export JSON téléchargé.');
  });

  elImporter.addEventListener('change', async () => {
    const fichier = elImporter.files?.[0];
    if (!fichier) return;
    try {
      const contenu = JSON.parse(await fichier.text());
      await importerTout(contenu);
      etudiants = await tous();
      afficherListe();
      afficherMessage('Import JSON terminé.');
    } catch {
      afficherMessage('Fichier JSON invalide.');
    }
    elImporter.value = '';
  });

  elActiverNotif.addEventListener('click', async () => {
    if (!('Notification' in window)) {
      afficherMessage('Notifications non prises en charge.');
      return;
    }
    const perm = await Notification.requestPermission();
    afficherMessage(
      perm === 'granted' ? 'Notifications activées.' : 'Notifications refusées.',
    );
  });

  window.addEventListener('online', () => {
    majReseau();
    lancerSynchro();
  });
  window.addEventListener('offline', majReseau);
}

async function demarrer() {
  remplirSelects();
  gererInstallation();
  enregistrerServiceWorker();
  majReseau();
  brancherEvenements();

  await initialiser();
  etudiants = await tous();
  afficherListe();

  demarrerRouteur((vue) => {
    if (vue === 'stats') afficherStats();
  });

  lancerSynchro();
}

demarrer();
