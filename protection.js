/* HONOLYS. Protection du site : copies, encadrements, visuels et adresse de contact. */
(() => {
  'use strict';
  const racine = document.documentElement;
  const SITE = 'https://honolys.fr/';
  const officiel = racine.hasAttribute('data-apercu')
    || /(^|\.)honolys\.fr$|^localhost$|^127\.0\.0\.1$|^honolys-fr\.translate\.goog$/i.test(location.hostname);
  const libre = document.body.dataset.copie === 'libre';
  const tous = (selecteur) => Array.from(document.querySelectorAll(selecteur));

  /* Adresse de contact : composée ici, absente du code des pages. */
  const adresse = ['contact', 'honolys.fr'].join('\u0040');
  tous('[data-adresse]').forEach((place) => {
    const lien = document.createElement('a');
    lien.href = `mailto:${adresse}${place.dataset.objet ? `?subject=${encodeURIComponent(place.dataset.objet)}` : ''}`;
    lien.textContent = adresse;
    if (place.className) lien.className = place.className;
    place.replaceWith(lien);
  });

  /* Page servie ailleurs que sur le site officiel : on le dit, et on coupe les formulaires. */
  if (!officiel) {
    const avis = document.createElement('div');
    avis.className = 'copie';
    avis.setAttribute('role', 'alert');
    avis.append('Cette page est une copie du site HONOLYS. ');
    const lien = document.createElement('a');
    lien.href = SITE;
    lien.rel = 'noopener';
    lien.textContent = 'Ouvrir le site officiel';
    avis.append(lien);
    document.body.prepend(avis);
    tous('form').forEach((formulaire) => formulaire.remove());
  }

  /* Page affichée dans le cadre d'un autre site : seul le lien officiel reste. */
  let encadree = false;
  try { encadree = window.top !== window.self; } catch { encadree = true; }
  if (encadree && !racine.hasAttribute('data-apercu')) {
    const lien = document.createElement('a');
    lien.href = SITE;
    lien.target = '_top';
    lien.className = 'btn btn-teal btn-lg';
    lien.textContent = 'Ouvrir honolys.fr';
    document.body.replaceChildren(lien);
    return;
  }

  /* Visuels : ni menu d'enregistrement, ni glisser-déposer. Le texte reste lisible et accessible. */
  const surVisuel = (cible) => cible instanceof Element && cible.closest('[data-visuel], img, video');
  ['contextmenu', 'dragstart'].forEach((type) => document.addEventListener(type, (evenement) => {
    if (surVisuel(evenement.target)) evenement.preventDefault();
  }));

  /* Copie d'un long passage : un extrait, avec sa source. Les pages juridiques restent copiables en entier. */
  if (!libre) document.addEventListener('copy', (evenement) => {
    if (evenement.target instanceof Element && evenement.target.closest('input, textarea, pre')) return;
    const texte = String(window.getSelection() || '').trim();
    if (texte.length < 140 || !evenement.clipboardData) return;
    const extrait = texte.length > 420 ? `${texte.slice(0, 420).replace(/\s+\S*$/, '')} […]` : texte;
    evenement.clipboardData.setData('text/plain', `${extrait}\n\n© HONOLYS, reproduction soumise à autorisation. Source : ${SITE}`);
    evenement.preventDefault();
  });
})();
