# GestÉtu — Application Web Progressive

Application de gestion des étudiants réalisée dans le cadre du TP fil-rouge **GestÉtu** (ESGAE Brazzaville, LPGL — Étapes 1 à 11).

## Structure du projet

- `index.html`, `hors-ligne.html`, `manifest.json`, `sw.js` : coquille PWA, page de secours hors ligne, manifeste d'installation et Service Worker (`v6`).
- `css/style.css` : styles mobile-first (thème clair/sombre, barre d'onglets fixe, accessibilité).
- `js/` : modules ES natifs (`app.js`, `etudiants.js`, `db.js`, `stockage.js`, `config.js`, `sync.js`, `natif.js`, `routeur.js`).
- `donnees.json` et `serveur/db.json` : jeu initial de 8 étudiants.
- `icons/` : icônes PNG `192x192`, `512x512` et `512x512` maskable.
- `tests/` : tests unitaires (`node:test`) et test E2E Playwright (`tests/e2e.spec.js`).
- `.github/workflows/deploiement.yml` : déploiement automatique sur GitHub Pages.

## Lancer et tester en local

```bash
npm install
npm test
```

Pour installer le navigateur Chromium de Playwright et exécuter le test E2E :

```bash
npx playwright install chromium
npm run e2e
```

Pour démarrer l'API locale de synchronisation (`json-server`) en parallèle d'un serveur statique (`npx http-server -p 8080 -c-1` ou Live Server) :

```bash
npm run api
```

## Publier sur GitHub (`GestEtu`)

Pensez à exécuter `npm install` localement avant le premier push afin de générer et commiter `package-lock.json` (requis par `npm ci` dans GitHub Actions).

```bash
git init
git add .
git commit -m "Initialisation du projet GestEtu (étapes 1 à 11)"
git branch -M main
git remote add origin https://github.com/<votre-compte>/GestEtu.git
git push -u origin main
```

Sur GitHub, activez ensuite **Settings → Pages → Build and deployment → Source : GitHub Actions**. Votre PWA sera accessible à l'adresse :

`https://<votre-compte>.github.io/GestEtu/`
