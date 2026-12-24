/* HONOLYS. Contact WhatsApp : le numéro est assemblé à l'affichage, jamais écrit en clair dans le code. */
(() => {
  'use strict';
  let ligne = '';
  try { ligne = atob('NzcwMTEyMjc5MzM=').split('').reverse().join(''); } catch { return; }
  if (!/^\d{8,15}$/.test(ligne)) return;
  const texteParDefaut = 'Bonjour, je souhaite en savoir plus sur HONOLYS.';
  const adresse = texte => `https://wa.me/${ligne}?text=${encodeURIComponent(texte || texteParDefaut)}`;
  const relier = lien => { lien.href = adresse(lien.dataset.waTexte); lien.target = '_blank'; lien.rel = 'noopener'; };

  document.querySelectorAll('[data-wa]').forEach(relier);
  document.querySelectorAll('[data-wa-numero]').forEach(place => { place.textContent = ('0' + ligne.slice(2)).replace(/(\d{2})(?=\d)/g, '$1\u00a0'); });

  // Bouton présent sur chaque page ; il s'efface quand le pied de page, qui le reprend, arrive à l'écran.
  const bouton = document.createElement('a');
  bouton.className = 'wa-fixe';
  bouton.dataset.waTexte = document.body.dataset.waTexte || '';
  bouton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 0 0-7.7 13.650L3 21l4.5-1.25A9 9 0 1 0 12 3Z"/><path d="M8.5 11.5h7M8.5 14.5h4.5"/></svg><span>WhatsApp</span>';
  bouton.setAttribute('aria-label', 'Écrire à HONOLYS sur WhatsApp, nouvel onglet');
  relier(bouton);
  document.body.append(bouton);
  const pied = document.querySelector('.site-footer');
  if (pied && 'IntersectionObserver' in window) new IntersectionObserver(([entree]) => bouton.classList.toggle('efface', entree.isIntersecting)).observe(pied);
})();
