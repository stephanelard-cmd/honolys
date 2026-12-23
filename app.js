/* HONOLYS. Interactions de la page d'accueil, sans dépendance. */
(() => {
  'use strict';
  const racine = document.documentElement;
  racine.classList.replace('no-js', 'js');

  const $ = (s, zone = document) => zone.querySelector(s);
  const $$ = (s, zone = document) => Array.from(zone.querySelectorAll(s));
  const sobre = window.matchMedia('(prefers-reduced-motion: reduce)');
  const annonce = $('#global-live');
  const annoncer = (texte) => { if (annonce) { annonce.textContent = ''; setTimeout(() => { annonce.textContent = texte; }, 60); } };
  const adresse = ['contact', 'honolys.fr'].join('\u0040');

  /* ---------- En-tête, avancée de la lecture et du fil de la journée ---------- */
  const entete = $('#site-header');
  if (!entete) return; // page vidée par protection.js (affichage dans le cadre d'un autre site)
  const moments = $('#moments');
  const suivre = () => {
    entete.classList.toggle('is-scrolled', scrollY > 8);
    const reste = racine.scrollHeight - innerHeight;
    entete.style.setProperty('--reading-progress', reste > 0 ? Math.min(1, Math.max(0, scrollY / reste)) : 0);
    if (moments) {
      const cadre = moments.getBoundingClientRect();
      moments.style.setProperty('--avance', Math.min(1, Math.max(0, (innerHeight * .55 - cadre.top) / cadre.height)).toFixed(4));
    }
  };
  let prevu = false;
  const planifier = () => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; suivre(); }); } };
  suivre();
  addEventListener('scroll', planifier, { passive: true });
  addEventListener('resize', planifier, { passive: true });

  if ('IntersectionObserver' in window) {
    const liens = new Map($$('.main-nav a[href^="#"]').map((lien) => [lien.hash.slice(1), lien]));
    const lecture = new IntersectionObserver((entrees) => entrees.forEach((entree) => {
      const lien = liens.get(entree.target.id);
      if (entree.isIntersecting) liens.forEach((autre) => { if (autre === lien) autre.setAttribute('aria-current', 'true'); else autre.removeAttribute('aria-current'); });
      else lien.removeAttribute('aria-current');
    }), { rootMargin: '-45% 0px -54% 0px' });
    liens.forEach((_, id) => { const section = document.getElementById(id); if (section) lecture.observe(section); });

    /* Chaque visuel se joue une fois, à son arrivée à l'écran. */
    const jeu = new IntersectionObserver((entrees) => entrees.forEach((entree) => {
      if (!entree.isIntersecting) return;
      entree.target.classList.add('vu');
      jeu.unobserve(entree.target);
    }), { threshold: .45 });
    if (!sobre.matches) $$('.visuel').forEach((visuel) => jeu.observe(visuel));
  }

  /* ---------- Fenêtres : menu et contact ---------- */
  const fenetres = $$('dialog');
  const menu = $('#menu-dialog');
  const bouton = $('.menu-toggle');
  const contact = $('#contact-dialog');
  let origine = null;
  let destination = null;
  const ouverte = () => fenetres.some((f) => f.open);
  const ouvrir = (fenetre, depuis) => {
    if (!fenetre || fenetre.open) return;
    fenetres.forEach((autre) => { if (autre.open) autre.close(); });
    origine = menu.contains(depuis) ? bouton : (depuis || document.activeElement);
    fenetre.showModal();
    document.body.classList.add('is-locked');
    if (fenetre === menu) bouton.setAttribute('aria-expanded', 'true');
    barre();
  };
  fenetres.forEach((fenetre) => {
    $$('[data-close]', fenetre).forEach((b) => b.addEventListener('click', () => fenetre.close()));
    fenetre.addEventListener('click', (e) => {
      if (e.target !== fenetre || fenetre === menu) return;
      const r = fenetre.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fenetre.close();
    });
    fenetre.addEventListener('close', () => {
      if (fenetre === menu) bouton.setAttribute('aria-expanded', 'false');
      if (ouverte()) return; // le contact a pu s'ouvrir depuis le menu
      document.body.classList.remove('is-locked');
      if (destination) {
        const cible = destination;
        destination = null;
        cible.scrollIntoView({ behavior: sobre.matches ? 'auto' : 'smooth' });
        const titre = $('h2', cible) || cible;
        if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
        titre.focus({ preventScroll: true });
      } else if (origine && document.contains(origine) && origine.offsetParent !== null) origine.focus();
      origine = null;
      barre();
    });
  });
  bouton.addEventListener('click', () => ouvrir(menu, bouton));
  $$('a[href^="#"]', menu).forEach((lien) => lien.addEventListener('click', (e) => {
    const cible = document.querySelector(lien.hash);
    if (!cible) return;
    e.preventDefault();
    destination = cible;
    menu.close();
  }));
  addEventListener('resize', () => { if (menu.open && innerWidth > 1240) menu.close(); }, { passive: true });

  /* ---------- Le film ---------- */
  const lecteur = $('#lecteur');
  const film = $('#film-video');
  if (lecteur && film) {
    const etat = $('#film-etat');
    const lancer = () => {
      etat.textContent = '';
      lecteur.classList.add('lance');
      const essai = film.play();
      if (essai && essai.catch) essai.catch(() => { etat.textContent = 'La lecture n’a pas démarré. Appuyez sur le bouton de lecture du film.'; });
      film.focus({ preventScroll: true });
    };
    $$('[data-film]').forEach((bouton) => bouton.addEventListener('click', (e) => {
      e.preventDefault();
      if (!lecteur.contains(bouton)) lecteur.scrollIntoView({ behavior: sobre.matches ? 'auto' : 'smooth', block: 'center' });
      lancer();
    }));
    film.addEventListener('playing', () => { etat.textContent = ''; lecteur.classList.add('lance'); });
    const panne = () => { etat.textContent = 'Le film n’a pas pu être chargé. Son contenu est résumé en texte sous le lecteur.'; };
    film.addEventListener('error', panne);
    $('source', film).addEventListener('error', panne);
  }

  /* ---------- Contact : envoi par le serveur HONOLYS, WhatsApp en option ---------- */
  const formulaire = $('#contact-form');
  let dernierMessage = '';
  if (contact && formulaire) {
    const titre = $('#contact-title');
    const champ = { nom: $('#f-name'), email: $('#f-email'), message: $('#f-message') };
    const libelle = $('[data-message-label]', formulaire);
    const envoye = $('#contact-sent');
    const repli = $('#contact-fallback');
    const refus = $('#contact-error');
    const envoyer = $('[data-send]', formulaire);
    const whatsapp = $('[data-whatsapp-btn]', formulaire);
    let ligne = '';
    try { ligne = atob(formulaire.dataset.w || '').split('').reverse().join('').replace(/\D/g, ''); } catch { ligne = ''; }
    if (/^\d{8,15}$/.test(ligne)) whatsapp.hidden = false;
    const forme = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const vider = () => { envoye.hidden = repli.hidden = refus.hidden = true; refus.textContent = ''; };
    const choisir = (intention) => {
      const question = intention === 'question';
      $$('input[name="intent"]', formulaire).forEach((r) => { r.checked = r.value === (question ? 'question' : 'presentation'); });
      titre.textContent = question ? 'Poser une question' : 'Demander une présentation';
      libelle.innerHTML = question ? 'Votre question' : 'Votre message <span class="opt">(facultatif)</span>';
      champ.message.required = question;
    };
    const signaler = (element, id, fautif) => { element.setAttribute('aria-invalid', String(fautif)); $(`#${id}`).hidden = !fautif; };

    $$('[data-contact]').forEach((lien) => lien.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button > 0 || typeof contact.showModal !== 'function') return;
      choisir(lien.dataset.contact);
      vider();
      ouvrir(contact, lien);
      if (!contact.open) return;
      e.preventDefault();
      setTimeout(() => { if (contact.open) champ.nom.focus(); }, 30);
    }));
    $$('input[name="intent"]', formulaire).forEach((r) => r.addEventListener('change', () => choisir(r.value)));
    champ.nom.addEventListener('input', () => { if (champ.nom.value.trim()) signaler(champ.nom, 'f-name-error', false); });
    champ.email.addEventListener('input', () => { if (forme.test(champ.email.value.trim())) signaler(champ.email, 'f-email-error', false); });
    champ.message.addEventListener('input', () => { if (champ.message.value.trim()) signaler(champ.message, 'f-message-error', false); });

    const lire = () => {
      const donnees = new FormData(formulaire);
      const v = (cle) => String(donnees.get(cle) || '').trim();
      const intention = v('intent') === 'question' ? 'question' : 'presentation';
      const fautes = [
        [champ.nom, 'f-name-error', !v('name')],
        [champ.email, 'f-email-error', !forme.test(v('email'))],
        [champ.message, 'f-message-error', intention === 'question' && !v('message')],
      ];
      fautes.forEach(([element, id, fautif]) => signaler(element, id, fautif));
      const premiere = fautes.find(([, , fautif]) => fautif);
      if (premiere) { premiere[0].focus(); return null; }
      return { intention, nom: v('name'), email: v('email'), specialite: v('specialty'), lieu: v('place'), telephone: v('phone'), message: v('message'), site: v('site') };
    };
    const objet = (d) => (d.intention === 'question' ? 'Question sur HONOLYS' : 'Demande de présentation HONOLYS');
    const rediger = (d) => [
      'Bonjour,', '',
      d.intention === 'question' ? 'J’ai une question sur HONOLYS.' : 'Je souhaite une présentation de HONOLYS.', '',
      `Nom : ${d.nom}`, `E-mail : ${d.email}`,
      ...(d.specialite ? [`Spécialité : ${d.specialite}`] : []),
      ...(d.lieu ? [`Ville ou établissement : ${d.lieu}`] : []),
      ...(d.telephone ? [`Téléphone : ${d.telephone}`] : []),
      ...(d.message ? ['', d.message] : []),
      '', 'Bien cordialement,', d.nom,
    ].join('\n');

    const transmettre = async (d) => {
      const arret = new AbortController();
      const delai = setTimeout(() => arret.abort(), 15000);
      try {
        const reponse = await fetch(formulaire.dataset.endpoint, {
          method: 'POST', mode: 'cors', credentials: 'omit',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: arret.signal,
        });
        const corps = await reponse.json().catch(() => ({}));
        return reponse.ok && corps.ok === true ? { ok: true } : { ok: false, statut: reponse.status, erreur: typeof corps.erreur === 'string' ? corps.erreur : '' };
      } catch {
        return { ok: false, statut: 0, erreur: '' };
      } finally {
        clearTimeout(delai);
      }
    };
    const occuper = (oui) => {
      envoyer.disabled = oui;
      envoyer.setAttribute('aria-busy', String(oui));
      $('span', envoyer).textContent = oui ? 'Envoi en cours…' : 'Envoyer ma demande';
    };

    formulaire.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (envoyer.disabled) return;
      vider();
      const d = lire();
      if (!d) return;
      dernierMessage = `Objet : ${objet(d)}\n\n${rediger(d)}`;
      occuper(true);
      const resultat = await transmettre(d);
      occuper(false);
      if (resultat.ok) {
        $('[data-sent-email]', envoye).textContent = d.email;
        envoye.hidden = false;
        envoye.focus({ preventScroll: true });
        envoye.scrollIntoView({ block: 'center' });
        champ.message.value = '';
        annoncer('Votre demande est envoyée.');
        return;
      }
      // Refus explicite du serveur (champ à corriger, demandes trop rapprochées) : on l'affiche.
      if ((resultat.statut === 400 || resultat.statut === 429) && resultat.erreur) {
        refus.textContent = resultat.erreur;
        refus.hidden = false;
        return;
      }
      // Serveur injoignable : le message part de la messagerie du visiteur.
      repli.hidden = false;
      repli.focus();
      location.href = `mailto:${adresse}?subject=${encodeURIComponent(objet(d))}&body=${encodeURIComponent(rediger(d))}`;
    });

    whatsapp.addEventListener('click', () => {
      vider();
      const d = lire();
      if (!d || !ligne) return;
      dernierMessage = `${objet(d)}\n\n${rediger(d)}`;
      window.open(`https://wa.me/${ligne}?text=${encodeURIComponent(dernierMessage)}`, '_blank', 'noopener');
    });
  }

  /* ---------- Copier l'adresse ou le message préparé ---------- */
  const copier = async (texte, hote) => {
    try { if (navigator.clipboard && isSecureContext) { await navigator.clipboard.writeText(texte); return true; } } catch { /* repli ci-dessous */ }
    const zone = document.createElement('textarea');
    zone.value = texte;
    zone.setAttribute('readonly', '');
    zone.className = 'visually-hidden';
    (hote || document.body).append(zone);
    zone.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    zone.remove();
    return ok;
  };
  $$('[data-copier-adresse], [data-copy-message]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', async () => {
      const texte = b.hasAttribute('data-copy-message') ? dernierMessage : adresse;
      if (!texte) return;
      const libelle = $('span', b);
      const initial = libelle.textContent;
      const ok = await copier(texte, b.closest('dialog'));
      libelle.textContent = ok ? 'Copié' : 'Copie impossible : sélectionnez le texte';
      b.classList.toggle('is-done', ok);
      annoncer(ok ? 'Copié dans le presse-papiers.' : 'La copie automatique n’est pas disponible.');
      setTimeout(() => { libelle.textContent = initial; b.classList.remove('is-done'); }, 2600);
    });
  });

  /* ---------- Bouton fixe sur téléphone ---------- */
  const fixe = $('#mobile-cta');
  const telephone = window.matchMedia('(max-width: 720px)');
  const etat = { haut: true, bas: false };
  let retrait = 0;
  function barre() {
    if (!fixe) return;
    clearTimeout(retrait);
    if (telephone.matches && !etat.haut && !etat.bas && !ouverte()) {
      fixe.hidden = false;
      fixe.inert = false;
      requestAnimationFrame(() => fixe.classList.remove('is-away'));
    } else if (!fixe.hidden) {
      fixe.classList.add('is-away');
      fixe.inert = true;
      retrait = setTimeout(() => { fixe.hidden = true; }, sobre.matches ? 0 : 360);
    }
  }
  if (fixe && 'IntersectionObserver' in window) {
    fixe.classList.add('is-away');
    new IntersectionObserver(([e]) => { etat.haut = e.isIntersecting || e.boundingClientRect.top > 0; barre(); }).observe($('#hero-actions'));
    const visibles = new Map();
    const fin = new IntersectionObserver((entrees) => { entrees.forEach((e) => visibles.set(e.target, e.isIntersecting)); etat.bas = [...visibles.values()].some(Boolean); barre(); });
    [$('#contact'), $('.site-footer')].forEach((zone) => fin.observe(zone));
    telephone.addEventListener('change', barre);
  }
})();
