// Routeur par ancre (#/liste, #/ajout, #/stats)

const VUES = ['liste', 'ajout', 'stats'];

export function demarrerRouteur(quandLaVueChange) {
  function appliquer() {
    const brute = location.hash.replace(/^#\/?/, '').trim();
    const vue = VUES.includes(brute) ? brute : 'liste';

    for (const nom of VUES) {
      const section = document.getElementById(`vue-${nom}`);
      if (section) section.hidden = nom !== vue;

      const lien = document.querySelector(`.onglets a[href="#/${nom}"]`);
      if (lien) {
        if (nom === vue) lien.setAttribute('aria-current', 'page');
        else lien.removeAttribute('aria-current');
      }
    }

    const titre = document.querySelector(`#vue-${vue} h2`);
    if (titre) titre.focus();

    if (typeof quandLaVueChange === 'function') {
      quandLaVueChange(vue);
    }
  }

  window.addEventListener('hashchange', appliquer);
  appliquer();
}
