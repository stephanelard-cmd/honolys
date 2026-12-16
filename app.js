/* HONOLYS — interactions du site de présentation.
   JavaScript sans dépendance. Toutes les données affichées sont fictives. */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motionQuery.matches;
  const hasIO = 'IntersectionObserver' in window;
  const NBSP = '\u00a0';
  const globalLive = $('#global-live');

  const onMotionChange = (callback) => {
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', callback);
    else if (motionQuery.addListener) motionQuery.addListener(callback);
  };
  const announce = (region, message) => {
    if (!region) return;
    region.textContent = '';
    window.setTimeout(() => { region.textContent = message; }, 60);
  };
  const restart = (element, className) => {
    if (!element || reduced()) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  };
  const inViewport = (element) => {
    const rect = element.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
  };
  const pct = (value) => value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace(/\u202f/g, NBSP) + NBSP + '%';
  const plural = (n, word) => `${n}${NBSP}${word}${n > 1 ? 's' : ''}`;
  const eur = (value, digits = 0) => value.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/\u202f/g, NBSP) + NBSP + '€';
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const setChip = (element, kind, text, iconName) => {
    if (!element) return;
    element.className = `chip chip-${kind}`;
    element.innerHTML = (iconName ? icon(iconName) : '') + text;
  };
  const scrollToElement = (element, block = 'start') => {
    element.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block });
  };

  /* ---------- En-tête ---------- */
  const header = $('#site-header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    header.style.setProperty('--reading-progress', distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  const navLinks = $$('.main-nav a[href^="#"]');
  if (hasIO && navLinks.length) {
    const byId = new Map(navLinks.map((link) => [link.getAttribute('href').slice(1), link]));
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = byId.get(entry.target.id);
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach((other) => other.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
        } else if (link.getAttribute('aria-current') === 'true') {
          link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    byId.forEach((_, id) => { const section = document.getElementById(id); if (section) navObserver.observe(section); });
  }

  /* ---------- Séquence d'ouverture ---------- */
  const heroStage = $('#hero-stage');
  const heroReplay = $('#hero-replay');
  if (heroStage && heroReplay) {
    const syncReplay = () => { heroReplay.hidden = reduced(); };
    syncReplay();
    onMotionChange(syncReplay);
    heroReplay.addEventListener('click', () => restart(heroStage, 'is-playing'));
  }

  /* ---------- Constat : les outils se rassemblent sur un même fil ---------- */
  const thread = $('#thread');
  if (thread && hasIO && !reduced() && !inViewport(thread)) {
    thread.classList.add('is-pending');
    const threadObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      thread.classList.remove('is-pending');
      threadObserver.disconnect();
    }, { threshold: 0.4 });
    threadObserver.observe(thread);
  }

  /* ---------- Le film ---------- */
  const video = $('#film-video');
  const player = $('#player');
  const playerStatus = $('#player-status');
  const chapterButtons = $$('.chapter-list [data-seek]');
  const chapterStarts = chapterButtons.map((button) => Number(button.dataset.seek));

  const setPlayerStatus = (html) => { if (playerStatus) playerStatus.innerHTML = html; };
  const markChapter = () => {
    if (!video || !player.classList.contains('is-started')) return;
    let index = 0;
    chapterStarts.forEach((start, i) => { if (video.currentTime >= start - 0.05) index = i; });
    chapterButtons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  };
  const startFilm = (at) => {
    if (!video || !player) return;
    setPlayerStatus('');
    player.classList.add('is-started');
    if (typeof at === 'number') {
      if (video.readyState >= 1) video.currentTime = at;
      else video.addEventListener('loadedmetadata', () => { video.currentTime = at; markChapter(); }, { once: true });
    }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => setPlayerStatus('La lecture n’a pas démarré. Utilisez le bouton de lecture du lecteur.'));
    }
    markChapter();
  };

  if (video && player) {
    $$('[data-play-film]').forEach((button) => button.addEventListener('click', () => {
      const fromCover = button.classList.contains('player-cover');
      startFilm(player.classList.contains('is-started') ? undefined : 0);
      if (!fromCover) scrollToElement(player, 'center');
      try { video.focus({ preventScroll: true }); } catch (error) { video.focus(); }
    }));
    chapterButtons.forEach((button) => button.addEventListener('click', () => {
      const at = Number(button.dataset.seek);
      startFilm(at);
      if (video.readyState >= 1) video.currentTime = at;
      announce(globalLive, `Lecture du film à partir de ${button.querySelector('time').textContent}, ${button.querySelector('span').textContent}.`);
    }));
    video.addEventListener('play', () => player.classList.add('is-started'));
    video.addEventListener('timeupdate', markChapter);
    const reportError = () => {
      const source = $('source', video);
      const href = source ? source.getAttribute('src') : '';
      setPlayerStatus(`La vidéo n’a pas pu être chargée.${href ? ` <a href="${href}">Ouvrir le fichier du film</a>.` : ''}`);
    };
    video.addEventListener('error', reportError);
    const source = $('source', video);
    if (source) source.addEventListener('error', reportError);
  }

  /* ---------- Une journée au cabinet ---------- */
  const steps = $$('.step');
  const clockTime = $('#clock-time');
  const clockLabel = $('#clock-label');
  const clockFill = $('#clock-fill');
  let activeStep = -1;
  const setActiveStep = (index) => {
    if (index === activeStep || !steps[index]) return;
    activeStep = index;
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    if (clockTime) {
      clockTime.textContent = steps[index].dataset.time;
      restart(clockTime, 'is-ticking');
    }
    if (clockLabel) clockLabel.textContent = steps[index].dataset.label;
    if (clockFill) clockFill.style.width = `${((index + 1) / steps.length) * 100}%`;
  };
  if (steps.length && hasIO) {
    const stepObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActiveStep(steps.indexOf(entry.target)); });
    }, { rootMargin: '-40% 0px -50% 0px' });
    steps.forEach((step) => stepObserver.observe(step));

    const figures = $$('.step-figure');
    if (!reduced()) {
      figures.forEach((figure) => { if (!inViewport(figure)) figure.classList.add('is-pending'); });
      const figureObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || !entry.target.classList.contains('is-pending')) return;
          entry.target.classList.remove('is-pending');
          entry.target.classList.add('is-played');
          figureObserver.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      figures.forEach((figure) => { if (figure.classList.contains('is-pending')) figureObserver.observe(figure); });
    }
  }

  onMotionChange(() => {
    if (!reduced()) return;
    $$('.is-pending').forEach((element) => element.classList.remove('is-pending'));
  });

  /* ---------- Démonstrations à choisir dans un module (Honoraires : règlement ou OPTAM-ACO) ---------- */
  const showSubDemo = (target, animate = true) => {
    const zone = target && target.closest('.demo-zone');
    if (!zone) return;
    $$('[data-show]', zone).forEach((button) => {
      const on = button.dataset.show === target.id;
      button.setAttribute('aria-pressed', String(on));
      const demo = document.getElementById(button.dataset.show);
      if (demo) demo.hidden = !on;
    });
    if (animate) restart(target, 'is-entering');
  };
  $$('.demo-switch [data-show]').forEach((button) => button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.show);
    if (target) showSubDemo(target);
  }));
  $$('.demo-switch').forEach((group) => {
    const first = $('[data-show]', group);
    const target = first && document.getElementById(first.dataset.show);
    if (target) showSubDemo(target, false);
  });

  /* ---------- Modules : cartes, panneaux et comparatif ---------- */
  const tablist = $('#module-tabs');
  const tabs = tablist ? $$('[role="tab"]', tablist) : [];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const compareTable = $('[data-compare]');
  let currentTab = 0;

  const keepTabVisible = (tab) => {
    if (tablist.scrollWidth <= tablist.clientWidth) return;
    const left = tab.offsetLeft - 24;
    const right = tab.offsetLeft + tab.offsetWidth + 24;
    if (left < tablist.scrollLeft) tablist.scrollTo({ left, behavior: reduced() ? 'auto' : 'smooth' });
    else if (right > tablist.scrollLeft + tablist.clientWidth) tablist.scrollTo({ left: right - tablist.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  };
  const selectTab = (index, { focus = false, animate = true } = {}) => {
    if (!tabs[index]) return;
    currentTab = index;
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (panels[i]) panels[i].hidden = !on;
    });
    if (compareTable) compareTable.dataset.active = String(index + 1);
    if (animate) restart(panels[index], 'is-entering');
    if (focus) tabs[index].focus();
    keepTabVisible(tabs[index]);
  };
  // Ouvre le module qui contient l'élément visé (panneau ou démonstration interne, par ex. #module-optam).
  const panelIndexOf = (id) => {
    const target = id ? document.getElementById(id) : null;
    if (!target) return { index: -1, target: null };
    return { index: panels.findIndex((panel) => panel && panel.contains(target)), target };
  };
  // Anciennes adresses (module 2 renommé « Programmation » le 28/11/2026).
  const ANCRES_RENOMMEES = { 'module-parcours': 'module-programmation', 'tab-parcours': 'module-programmation' };
  const revealInModules = (rawId, { scroll = false, animate = true } = {}) => {
    const id = ANCRES_RENOMMEES[rawId] || rawId;
    const { index, target } = panelIndexOf(id);
    if (index < 0) return false;
    selectTab(index, { animate });
    if (target.hasAttribute('data-subdemo')) showSubDemo(target, animate);
    if (scroll) scrollToElement(tablist);
    return true;
  };
  if (tabs.length) {
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        selectTab(index);
        try { history.replaceState(null, '', `#${panels[index].id}`); } catch (error) { /* page intégrée */ }
      });
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        selectTab(next, { focus: true });
      });
    });
    let hashId = '';
    try { hashId = decodeURIComponent(window.location.hash.slice(1)); } catch (error) { hashId = ''; }
    if (revealInModules(hashId, { animate: false })) window.requestAnimationFrame(() => scrollToElement(tablist));
    else selectTab(0, { animate: false });

    window.addEventListener('hashchange', () => {
      let id = '';
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (error) { id = ''; }
      revealInModules(id, { scroll: true });
    });

    // Liens « Voir le module … » de la journée : ouvrent le bon module (et la bonne démonstration).
    $$('a[href^="#module-"]').forEach((link) => link.addEventListener('click', (event) => {
      const id = link.getAttribute('href').slice(1);
      if (!revealInModules(id, { scroll: true })) return; // ex. #module-secretariat : ancre simple
      event.preventDefault();
      try { history.replaceState(null, '', `#${id}`); } catch (error) { /* page intégrée */ }
      const { index } = panelIndexOf(id);
      try { panels[index].focus({ preventScroll: true }); } catch (error) { panels[index].focus(); }
    }));
  }


  /* ---------- Démonstration : mutuelle et règlement ---------- */
  const mutuelle = $('[data-demo="mutuelle"]');
  if (mutuelle) {
    const GARANTIE = 100; // prise en charge fictive des dépassements en chirurgie
    const HABITUEL = 150;
    const ECHEANCES = ['12 nov.', '12 déc.', '12 janv.', '12 févr.'];
    const mTabs = $$('[role="tab"]', mutuelle);
    const mPanels = mTabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const chip = $('[data-mut-chip]', mutuelle);
    const range = $('#mut-range');
    const output = $('#mut-output');
    const sentenceEl = $('#mut-sentence');
    const depEl = $('[data-mut-dep]', mutuelle);
    const coverEl = $('[data-mut-cover]', mutuelle);
    const racEl = $('[data-mut-rac]', mutuelle);
    const bar = $('[data-mut-bar]', mutuelle);
    const alertEl = $('[data-mut-alert]', mutuelle);
    const remind = $('[data-mut-remind]', mutuelle);
    const bubble = $('[data-mut-bubble]', mutuelle);
    const messageEl = $('[data-mut-message]', mutuelle);
    const planButtons = $$('[data-plan]', mutuelle);
    const schedule = $('[data-schedule]', mutuelle);
    const live = $('[data-live]', mutuelle);
    let dep = HABITUEL;
    let plan = 3;
    let reminded = false;
    let current = 0;
    let speakTimer = 0;

    const sentence = () => {
      const cover = Math.min(dep, GARANTIE);
      const rac = dep - cover;
      return rac === 0
        ? `Avec ${eur(dep)} de dépassement, la mutuelle prend en charge la totalité (estimation) : aucun reste à charge.`
        : `Avec ${eur(dep)} de dépassement, la mutuelle prend en charge ${eur(cover)} (estimation) et le reste à charge est de ${eur(rac)}.`;
    };
    const chipState = () => [
      ['ok', 'Garanties importées', 'check'],
      dep === HABITUEL ? ['soft', 'Devis du 3 octobre', ''] : ['warn', 'Nouveau devis envoyé', 'alert'],
      reminded ? ['ok', 'Relance envoyée', 'check'] : ['warn', 'Remboursement signalé', 'bell'],
      ['ok', `Échéancier en ${plan}${NBSP}fois`, 'check']
    ][current];
    const render = () => {
      const cover = Math.min(dep, GARANTIE);
      const rac = dep - cover;
      depEl.textContent = eur(dep);
      coverEl.textContent = eur(cover);
      racEl.textContent = eur(rac);
      bar.style.setProperty('--w', `${(cover / dep) * 100}%`);
      output.textContent = eur(dep);
      range.value = String(dep);
      range.setAttribute('aria-valuetext', `${dep} euros de dépassement`);
      range.style.setProperty('--p', `${((dep - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100}%`);
      sentenceEl.textContent = sentence();
      alertEl.textContent = `${eur(cover)} le jeudi 12 novembre. Règlement attendu : ${eur(dep)}.`;
      messageEl.textContent = `Bonjour M.${NBSP}Moreau, votre mutuelle vous a remboursé ${eur(cover)}. Votre règlement de ${eur(dep)} est disponible dans votre espace, en une fois ou en 3 ou 4${NBSP}fois.`;
      const cents = Math.round(dep * 100);
      const part = Math.floor(cents / plan);
      schedule.innerHTML = Array.from({ length: plan }, (_, k) => {
        const amount = (k === plan - 1 ? cents - part * (plan - 1) : part) / 100;
        const label = plan === 1 ? 'Règlement en une fois' : `${k === 0 ? '1re' : `${k + 1}e`} échéance`;
        return `<li style="--k:${k}"><time>${ECHEANCES[k]}</time><span>${label}</span><b>${eur(amount, 2)}</b></li>`;
      }).join('');
      planButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.plan) === plan)));
      const [kind, text, iconName] = chipState();
      setChip(chip, kind, text, iconName);
    };
    const selectStep = (index, focus) => {
      current = index;
      mTabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        mPanels[i].hidden = !on;
      });
      restart(mPanels[index], 'is-entering');
      if (focus) mTabs[index].focus();
      render();
    };
    mTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectStep(index, false));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight') next = (index + 1) % mTabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + mTabs.length) % mTabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = mTabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        selectStep(next, true);
      });
    });
    range.addEventListener('input', () => {
      dep = Number(range.value);
      render();
      window.clearTimeout(speakTimer);
      speakTimer = window.setTimeout(() => announce(live, sentence()), 450);
    });
    $('[data-mut-fit]', mutuelle).addEventListener('click', () => {
      dep = GARANTIE;
      render();
      announce(live, `Dépassement ajusté au contrat : ${eur(dep)}, aucun reste à charge. Un nouveau devis sera proposé au patient.`);
    });
    $('[data-mut-usual]', mutuelle).addEventListener('click', () => {
      dep = HABITUEL;
      render();
      announce(live, `Retour au dépassement habituel : ${eur(dep)}. ${sentence()}`);
    });
    remind.addEventListener('click', () => {
      if (reminded) return;
      reminded = true;
      remind.setAttribute('aria-disabled', 'true');
      remind.innerHTML = `${icon('check')}Relance envoyée`;
      bubble.hidden = false;
      restart(bubble, 'is-changing');
      render();
      announce(live, 'Relance envoyée à M. Moreau avec son lien de règlement. Simulation.');
    });
    planButtons.forEach((button) => button.addEventListener('click', () => {
      plan = Number(button.dataset.plan);
      render();
      restart(schedule, 'is-entering');
      const first = schedule.querySelector('b').textContent;
      announce(live, plan === 1 ? `Règlement en une fois : ${eur(dep, 2)}.` : `Échéancier en ${plan} fois, première échéance de ${first} le 12 novembre.`);
    }));
    selectStep(0, false);
  }

  /* ---------- Démonstration : honoraires ---------- */
  const fees = $('[data-demo="fees"]');
  if (fees) {
    const states = [
      { status: 'Devis envoyé', kind: 'soft', message: `Bonjour M.${NBSP}Moreau, votre devis est disponible dans votre espace patient.`, live: 'Étape 1 : devis envoyé au patient.' },
      { status: 'Bien reçu', kind: 'ok', iconName: 'check', message: `Merci, M.${NBSP}Moreau. La bonne réception de votre devis est confirmée et votre carte est enregistrée, sans débit.`, live: 'Étape 2 : bonne réception du devis confirmée, caution enregistrée sans débit.' },
      { status: 'À régler', kind: 'warn', message: `HONOLYS : votre règlement d’honoraires est disponible. Réglez en ligne, en une fois ou en 3 ou 4${NBSP}fois.`, live: 'Étape 3 : sortie confirmée, lien de règlement envoyé par SMS.' },
      { status: 'Réglé', kind: 'ok', iconName: 'check', message: `Règlement reçu. Merci, M.${NBSP}Moreau. Votre facture et vos ordonnances postopératoires sont dans votre espace.`, live: 'Étape 4 : honoraires réglés à la sortie, par carte. Facture et ordonnances postopératoires déposées.' }
    ];
    const buttons = $$('[data-fee-step]', fees);
    const statusChip = $('[data-fee-status]', fees);
    const timeline = $$('.fee-timeline li', fees);
    const message = $('[data-fee-message]', fees);
    const bubble = $('.bubble', fees);
    const live = $('[data-live]', fees);
    const setFee = (index, speak) => {
      const state = states[index];
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      setChip(statusChip, state.kind, state.status, state.iconName);
      timeline.forEach((item) => {
        const at = Number(item.dataset.at);
        item.classList.toggle('is-done', at <= index);
        item.classList.toggle('is-now', at === index);
      });
      message.textContent = state.message;
      restart(bubble, 'is-changing');
      if (speak) announce(live, state.live);
    };
    buttons.forEach((button) => button.addEventListener('click', () => setFee(Number(button.dataset.feeStep), true)));
    setFee(0, false);
  }

  /* ---------- Démonstration : OPTAM ---------- */
  const optam = $('[data-demo="optam"]');
  if (optam) {
    // Exemple fictif : base remboursable, dépassements et part au tarif opposable de l'année.
    const BASE = 96000;
    const DEPASSEMENTS = 55680;
    const OPPOSABLE = 21120;
    const ACTE = 240;
    const PLAFOND_TD = 70;
    const ENGAGEMENT_TO = 25;
    const ECHELLE_TO = 50;
    const range = $('#sim-range');
    const output = $('#sim-output');
    const result = $('#sim-result');
    const tdValue = $('[data-td]', optam);
    const toValue = $('[data-to]', optam);
    const tdFill = $('[data-td-fill]', optam);
    const toFill = $('[data-to-fill]', optam);
    const tdStatus = $('[data-td-status]', optam);
    const toStatus = $('[data-to-status]', optam);
    const live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('aria-live', 'polite');
    optam.appendChild(live);
    let speakTimer = 0;

    const update = (speak) => {
      const n = Number(range.value);
      const base = BASE + ACTE * n;
      const td = (DEPASSEMENTS / base) * 100;
      const to = ((OPPOSABLE + ACTE * n) / base) * 100;
      const reached = to >= ENGAGEMENT_TO - 1e-9;
      tdValue.textContent = pct(td);
      toValue.textContent = pct(to);
      tdFill.style.setProperty('--v', `${td}%`);
      toFill.style.setProperty('--v', `${Math.min(100, (to / ECHELLE_TO) * 100)}%`);
      toFill.classList.toggle('is-warn', !reached);
      if (td <= PLAFOND_TD) setChip(tdStatus, 'ok', 'Dans l’objectif', 'check');
      else setChip(tdStatus, 'warn', 'Au-dessus du plafond', 'alert');
      if (reached) setChip(toStatus, 'ok', 'Engagement atteint', 'check');
      else setChip(toStatus, 'warn', `Sous l’engagement de ${pct(ENGAGEMENT_TO - to).replace(NBSP + '%', '')}${NBSP}point${ENGAGEMENT_TO - to >= 2 ? 's' : ''}`, 'alert');
      output.textContent = `+${plural(n, 'acte')}`;
      range.setAttribute('aria-valuetext', `${plural(n, 'acte')} au tarif opposable`);
      range.style.setProperty('--p', `${(n / Number(range.max)) * 100}%`);
      const sentence = n === 0
        ? `Sans acte supplémentaire, la part projetée reste à ${pct(to)}.`
        : `Avec ${plural(n, 'acte')} de plus, la part projetée atteint ${pct(to)}${reached ? ' : engagement atteint.' : '.'}`;
      result.textContent = sentence;
      if (speak) {
        window.clearTimeout(speakTimer);
        speakTimer = window.setTimeout(() => announce(live, `${sentence} Taux de dépassement projeté : ${pct(td)}.`), 450);
      }
    };
    range.addEventListener('input', () => update(true));
    update(false);

    if (hasIO) {
      const optamObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        optam.classList.add('is-shown');
        optamObserver.disconnect();
      }, { threshold: 0.3 });
      optamObserver.observe(optam);
    } else {
      optam.classList.add('is-shown');
    }
  }

  /* ---------- Démonstration : module Programmation (lot de documents) ---------- */
  const parcours = $('[data-demo="parcours"]');
  if (parcours) {
    const screen = $('[data-parcours-screen]', parcours);
    const phone = $('[data-parcours-phone]', parcours);
    const propose = $('[data-parcours-propose]', parcours);
    const sign = $('[data-parcours-sign]', parcours);
    const reset = $('[data-parcours-reset]', parcours);
    const empty = $('[data-phone-empty]', parcours);
    const content = $('[data-phone-content]', parcours);
    const live = $('[data-live]', parcours);
    const piece = (name) => $(`[data-piece-state="${name}"]`, parcours);
    const phoneState = (name) => $(`[data-phone-state="${name}"]`, parcours);
    const phoneTick = (name) => $(`[data-phone-tick="${name}"]`, parcours);
    const flash = (element) => restart(element, 'is-flash');

    const setInitial = () => {
      screen.dataset.state = 'draft';
      phone.dataset.state = 'empty';
      setChip(piece('devis'), 'ok', 'Prêt');
      setChip(piece('consentement'), 'ok', 'Prêt');
      setChip(piece('ordo'), 'line', 'À valider');
      setChip(piece('postop'), 'line', 'À valider');
      propose.removeAttribute('aria-disabled');
      propose.innerHTML = 'Envoyer le lot au patient';
      empty.hidden = false;
      content.hidden = true;
      phoneState('devis').textContent = 'Réception à confirmer';
      phoneState('consent').textContent = 'À signer';
      phoneTick('devis').classList.remove('is-on');
      phoneTick('consent').classList.remove('is-on');
      sign.removeAttribute('aria-disabled');
      sign.disabled = false;
      sign.innerHTML = 'Parapher et signer <span>(simulation patient)</span>';
    };

    propose.addEventListener('click', () => {
      if (screen.dataset.state !== 'draft') return;
      screen.dataset.state = 'sent';
      setChip(piece('ordo'), 'ok', 'Signées', 'check');
      setChip(piece('postop'), 'soft', 'Après règlement');
      flash(piece('ordo'));
      flash(piece('postop'));
      propose.setAttribute('aria-disabled', 'true');
      propose.innerHTML = `${icon('check')}Lot envoyé à M.${NBSP}Moreau`;
      empty.hidden = true;
      content.hidden = false;
      restart(content, 'is-arriving');
      phone.dataset.state = 'sent';
      announce(live, 'Lot envoyé à M. Moreau, avec le lien du rendez-vous d’anesthésie. Les ordonnances préopératoires sont signées par votre clic. Dans l’aperçu du téléphone, le bouton Parapher et signer est disponible.');
    });

    sign.addEventListener('click', () => {
      if (phone.dataset.state !== 'sent') return;
      phone.dataset.state = 'signed';
      phoneState('devis').textContent = 'Bien reçu';
      phoneState('consent').textContent = 'Signé, pages paraphées';
      phoneTick('devis').classList.add('is-on');
      phoneTick('consent').classList.add('is-on');
      setChip(piece('devis'), 'ok', 'Bien reçu', 'check');
      setChip(piece('consentement'), 'ok', 'Signé', 'check');
      flash(piece('devis'));
      flash(piece('consentement'));
      sign.setAttribute('aria-disabled', 'true');
      sign.innerHTML = `Paraphé et signé <span>(simulation)</span>`;
      announce(live, 'M. Moreau a paraphé chaque page, signé le consentement et confirmé la bonne réception du devis, sans code SMS. Vous êtes prévenu. Simulation.');
    });

    reset.addEventListener('click', () => {
      setInitial();
      announce(live, 'Démonstration réinitialisée.');
    });
    setInitial();
  }

  /* ---------- Démonstration : secrétariat ---------- */
  const secretariat = $('[data-demo="secretariat"]');
  if (secretariat) {
    // Deux filtres combinés : le praticien (secrétariat de plusieurs praticiens) et l'état du dossier.
    const filterButtons = $$('[data-filter]', secretariat);
    const docButtons = $$('[data-doc-filter]', secretariat);
    const rows = $$('[data-dossiers] > li', secretariat);
    const live = $('[data-live]', secretariat);
    let statusFilter = 'all';
    let docFilter = 'all';
    const applyFilters = (speak) => {
      const counts = { all: 0 };
      let shown = 0;
      rows.forEach((row) => {
        const docOk = docFilter === 'all' || row.dataset.doc === docFilter;
        if (docOk) {
          counts.all += 1;
          counts[row.dataset.status] = (counts[row.dataset.status] || 0) + 1;
        }
        const visible = docOk && (statusFilter === 'all' || row.dataset.status === statusFilter);
        row.hidden = !visible;
        if (visible) { shown += 1; restart(row, 'is-entering'); }
      });
      filterButtons.forEach((button) => {
        const count = $('span', button);
        if (count) count.textContent = String(counts[button.dataset.filter] || 0);
      });
      if (speak) {
        const docButton = docButtons.find((button) => button.dataset.docFilter === docFilter);
        const who = docFilter === 'all' || !docButton ? 'tous praticiens' : docButton.textContent.replace(/\s*\d+\s*$/, '').trim();
        announce(live, `${plural(shown, 'dossier')} affiché${shown > 1 ? 's' : ''}, ${who}.`);
      }
    };
    filterButtons.forEach((button) => button.addEventListener('click', () => {
      statusFilter = button.dataset.filter;
      filterButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      applyFilters(true);
    }));
    docButtons.forEach((button) => button.addEventListener('click', () => {
      docFilter = button.dataset.docFilter;
      docButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      applyFilters(true);
    }));
    $$('[data-remind]', secretariat).forEach((button) => button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      button.setAttribute('aria-disabled', 'true');
      button.classList.add('is-done');
      button.innerHTML = `${icon('check')}Relancé`;
      const next = button.parentElement.querySelector('.row-next');
      if (next) next.textContent = `Relance envoyée par courriel à 12${NBSP}h${NBSP}30`;
      announce(live, `Relance envoyée à ${button.dataset.remind}. Simulation.`);
    }));
  }

  /* ---------- Démonstration : dossier médical ---------- */
  const dossier = $('[data-demo="dossier"]');
  if (dossier) {
    const subtabs = $$('[role="tab"]', dossier);
    const subpanels = subtabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const live = $('[data-live]', dossier);
    const selectSub = (index, focus) => {
      subtabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        subpanels[i].hidden = !on;
      });
      if (focus) subtabs[index].focus();
    };
    subtabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectSub(index, false));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight') next = (index + 1) % subtabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + subtabs.length) % subtabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = subtabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        selectSub(next, true);
      });
    });
    const inbox = $('[data-inbox]', dossier);
    const validate = $('[data-validate-doc]', dossier);
    const docList = $('[data-doc-list]', dossier);
    validate.addEventListener('click', () => {
      if (inbox.classList.contains('is-done')) { selectSub(1, false); return; }
      inbox.classList.add('is-done');
      $('.inbox-icon', inbox).innerHTML = icon('check');
      $('.inbox-text', inbox).innerHTML = `<b>Bilan biologique validé et classé</b><small>Ajouté aux documents du dossier</small>`;
      validate.textContent = 'Voir les documents';
      const item = document.createElement('li');
      item.className = 'is-new';
      item.innerHTML = `${icon('upload')}<span>Bilan biologique préopératoire<small>Envoyé par le patient, validé par le praticien</small></span><span class="chip chip-ok">Validé</span>`;
      docList.prepend(item);
      selectSub(1, false);
      announce(live, 'Bilan biologique validé et classé dans les documents du dossier. Onglet Documents affiché.');
    });
  }

  /* ---------- Dialogues ---------- */
  const body = document.body;
  const dialogs = $$('dialog');
  const menuDialog = $('#menu-dialog');
  const menuToggle = $('.menu-toggle');
  const contactDialog = $('#contact-dialog');
  const infoDialog = $('#info-dialog');
  let opener = null;
  let pendingTarget = null;

  const anyOpen = () => dialogs.some((dialog) => dialog.open);
  const openDialog = (dialog, from) => {
    if (!dialog || dialog.open) return;
    dialogs.forEach((other) => { if (other.open) other.close(); });
    opener = menuToggle && menuDialog && menuDialog.contains(from) ? menuToggle : (from || document.activeElement);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    body.classList.add('is-locked');
    if (dialog === menuDialog && menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
    updateMobileCta();
  };
  dialogs.forEach((dialog) => {
    $$('[data-close]', dialog).forEach((button) => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog || dialog === menuDialog) return;
      const rect = dialog.getBoundingClientRect();
      const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (!anyOpen()) body.classList.remove('is-locked');
      if (dialog === menuDialog && menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      // A menu close event can arrive after the contact dialog has opened.
      if (anyOpen()) return;
      if (pendingTarget) {
        const target = pendingTarget;
        pendingTarget = null;
        scrollToElement(target);
        const heading = target.querySelector('h2') || target;
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        try { heading.focus({ preventScroll: true }); } catch (error) { heading.focus(); }
      } else if (opener && document.contains(opener) && opener.offsetParent !== null) {
        opener.focus();
      }
      opener = null;
      updateMobileCta();
    });
  });

  if (menuToggle && menuDialog) {
    menuToggle.addEventListener('click', () => openDialog(menuDialog, menuToggle));
    $$('a[href^="#"]', menuDialog).forEach((link) => link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      pendingTarget = target;
      menuDialog.close();
    }));
    window.addEventListener('resize', () => { if (menuDialog.open && window.innerWidth > 1180) menuDialog.close(); }, { passive: true });
  }
  $$('[data-info]').forEach((button) => button.addEventListener('click', () => openDialog(infoDialog, button)));

  /* ---------- Contact : envoi direct par le serveur HONOLYS, WhatsApp en option ---------- */
  const form = $('#contact-form');
  let lastMessage = '';
  if (contactDialog && form) {
    const title = $('#contact-title');
    const messageLabel = $('[data-message-label]', form);
    const message = $('#f-message');
    const name = $('#f-name');
    const email = $('#f-email');
    const sent = $('#contact-sent');
    const fallback = $('#contact-fallback');
    const formError = $('#contact-error');
    const sendButton = $('[data-send]', form);
    const whatsappButton = $('[data-whatsapp-btn]', form);
    const endpoint = form.dataset.endpoint;
    // Numéro WhatsApp de HONOLYS (attribut data-whatsapp du formulaire), au format
    // international en chiffres seuls (ex. 33912345678). Vide : bouton masqué.
    const WHATSAPP_NUMERO = String(form.dataset.whatsapp || '').replace(/\D/g, '').replace(/^0(\d{9})$/, '33$1');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (whatsappButton && /^\d{8,15}$/.test(WHATSAPP_NUMERO)) whatsappButton.hidden = false;

    const resetStatus = () => { sent.hidden = true; fallback.hidden = true; formError.hidden = true; formError.textContent = ''; };
    const setIntent = (intent) => {
      const question = intent === 'question';
      $$('input[name="intent"]', form).forEach((radio) => { radio.checked = radio.value === (question ? 'question' : 'presentation'); });
      title.textContent = question ? 'Poser une question' : 'Demander une présentation';
      messageLabel.innerHTML = question ? 'Votre question' : 'Votre message <span class="opt">(facultatif)</span>';
      message.required = question;
    };
    const showError = (field, errorId, show) => {
      field.setAttribute('aria-invalid', show ? 'true' : 'false');
      $(`#${errorId}`).hidden = !show;
    };
    $$('[data-contact]').forEach((button) => button.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
      if (typeof contactDialog.showModal !== 'function') return;
      setIntent(button.dataset.contact);
      resetStatus();
      openDialog(contactDialog, button);
      if (!contactDialog.open) return;
      event.preventDefault();
      window.setTimeout(() => { if (contactDialog.open) name.focus(); }, 30);
    }));
    $$('input[name="intent"]', form).forEach((radio) => radio.addEventListener('change', () => setIntent(radio.value)));
    name.addEventListener('input', () => { if (name.value.trim()) showError(name, 'f-name-error', false); });
    email.addEventListener('input', () => { if (emailPattern.test(email.value.trim())) showError(email, 'f-email-error', false); });
    message.addEventListener('input', () => { if (message.value.trim()) showError(message, 'f-message-error', false); });

    /** Lit et vérifie le formulaire ; renvoie null et place le focus sur le premier champ à corriger. */
    const readForm = () => {
      const data = new FormData(form);
      const value = (key) => String(data.get(key) || '').trim();
      const intent = value('intent') === 'question' ? 'question' : 'presentation';
      const nameOk = Boolean(value('name'));
      const emailOk = emailPattern.test(value('email'));
      const messageOk = intent !== 'question' || Boolean(value('message'));
      showError(name, 'f-name-error', !nameOk);
      showError(email, 'f-email-error', !emailOk);
      showError(message, 'f-message-error', !messageOk);
      if (!nameOk) { name.focus(); return null; }
      if (!emailOk) { email.focus(); return null; }
      if (!messageOk) { message.focus(); return null; }
      return {
        intention: intent,
        nom: value('name'),
        email: value('email'),
        specialite: value('specialty'),
        lieu: value('place'),
        telephone: value('phone'),
        message: value('message'),
        site: value('site'),
      };
    };
    const composeText = (d) => {
      const lines = [
        'Bonjour,',
        '',
        d.intention === 'question' ? 'J’ai une question sur HONOLYS.' : 'Je souhaite une présentation de HONOLYS.',
        '',
        `Nom : ${d.nom}`,
        `E-mail : ${d.email}`
      ];
      if (d.specialite) lines.push(`Spécialité : ${d.specialite}`);
      if (d.lieu) lines.push(`Ville ou établissement : ${d.lieu}`);
      if (d.telephone) lines.push(`Téléphone : ${d.telephone}`);
      if (d.message) lines.push('', d.message);
      lines.push('', 'Bien cordialement,', d.nom);
      return lines.join('\n');
    };
    const subjectOf = (d) => (d.intention === 'question' ? 'Question sur HONOLYS' : 'Demande de présentation HONOLYS');

    /** Envoi au serveur HONOLYS : { ok } ou { ok: false, statut, erreur }. statut 0 = serveur injoignable. */
    const sendRequest = async (d) => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(d),
          signal: controller.signal
        });
        const body = await response.json().catch(() => ({}));
        return response.ok && body.ok === true ? { ok: true } : { ok: false, statut: response.status, erreur: typeof body.erreur === 'string' ? body.erreur : '' };
      } catch (error) {
        return { ok: false, statut: 0, erreur: '' };
      } finally {
        window.clearTimeout(timer);
      }
    };
    const setBusy = (busy) => {
      sendButton.disabled = busy;
      sendButton.setAttribute('aria-busy', busy ? 'true' : 'false');
      $('span', sendButton).textContent = busy ? 'Envoi en cours…' : 'Envoyer ma demande';
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sendButton.disabled) return;
      resetStatus();
      const d = readForm();
      if (!d) return;
      const subject = subjectOf(d);
      const text = composeText(d);
      lastMessage = `Objet : ${subject}\n\n${text}`;
      setBusy(true);
      const result = await sendRequest(d);
      setBusy(false);
      if (result.ok) {
        $('[data-sent-email]', sent).textContent = d.email;
        sent.hidden = false;
        sent.focus();
        message.value = '';
        announce(globalLive, 'Votre demande est envoyée.');
        return;
      }
      // Refus explicite du serveur (champ à corriger, demandes trop rapprochées) : on l'affiche.
      if ((result.statut === 400 || result.statut === 429) && result.erreur) {
        formError.textContent = result.erreur;
        formError.hidden = false;
        return;
      }
      // Serveur injoignable ou envoi indisponible : repli sur la messagerie du visiteur.
      fallback.hidden = false;
      fallback.focus();
      window.location.href = `mailto:contact@honolys.fr?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    });

    if (whatsappButton) whatsappButton.addEventListener('click', () => {
      resetStatus();
      const d = readForm();
      if (!d || !WHATSAPP_NUMERO) return;
      const text = `${subjectOf(d)}\n\n${composeText(d)}`;
      lastMessage = text;
      window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });
  }

  /* ---------- Copier ---------- */
  const copyText = async (text, host) => {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (error) { /* repli ci-dessous */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      (host || document.body).appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) { return false; }
  };
  $$('[data-copy], [data-copy-message]').forEach((button) => button.addEventListener('click', async () => {
    const text = button.hasAttribute('data-copy-message') ? lastMessage : button.dataset.copy;
    if (!text) return;
    const label = button.querySelector('span');
    const initial = label.textContent;
    const ok = await copyText(text, button.closest('dialog'));
    label.textContent = ok ? 'Copié' : 'Copie impossible : sélectionnez le texte';
    button.classList.toggle('is-done', ok);
    announce(globalLive, ok ? 'Copié dans le presse-papiers.' : 'La copie automatique n’est pas disponible.');
    window.setTimeout(() => { label.textContent = initial; button.classList.remove('is-done'); }, 2600);
  }));

  /* ---------- Barre d'action mobile ---------- */
  const mobileCta = $('#mobile-cta');
  const mobileQuery = window.matchMedia('(max-width: 720px)');
  let heroInView = true;
  let endInView = false;
  let hideTimer = 0;
  function updateMobileCta() {
    if (!mobileCta) return;
    const show = mobileQuery.matches && !heroInView && !endInView && !anyOpen();
    window.clearTimeout(hideTimer);
    if (show) {
      mobileCta.hidden = false;
      mobileCta.inert = false;
      window.requestAnimationFrame(() => mobileCta.classList.remove('is-away'));
    } else if (!mobileCta.hidden) {
      mobileCta.classList.add('is-away');
      mobileCta.inert = true;
      hideTimer = window.setTimeout(() => { mobileCta.hidden = true; }, reduced() ? 0 : 360);
    }
  }
  if (mobileCta && hasIO) {
    mobileCta.classList.add('is-away');
    const heroActions = $('#hero-actions');
    const ends = [$('#contact'), $('.site-footer')].filter(Boolean);
    const endState = new Map();
    if (heroActions) {
      new IntersectionObserver(([entry]) => { heroInView = entry.isIntersecting || entry.boundingClientRect.top > 0; updateMobileCta(); }).observe(heroActions);
    }
    const endObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => endState.set(entry.target, entry.isIntersecting));
      endInView = Array.from(endState.values()).some(Boolean);
      updateMobileCta();
    });
    ends.forEach((element) => endObserver.observe(element));
    const onQuery = () => updateMobileCta();
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onQuery);
    else if (mobileQuery.addListener) mobileQuery.addListener(onQuery);
  }
})();

/* Application de bureau : mise en pause de l’animation (iframe de même origine) */
(() => {
  'use strict';
  const button = document.getElementById('desk-pause');
  const frame = document.querySelector('.desk-frame iframe');
  if (!button || !frame) return;
  button.addEventListener('click', () => {
    const paused = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Reprendre l’animation' : 'Mettre l’animation en pause';
    try { frame.contentWindow.postMessage({ type: 'honolys-desk', paused }, window.location.origin); } catch (error) { /* iframe pas encore chargée */ }
  });
  frame.addEventListener('load', () => {
    if (button.getAttribute('aria-pressed') === 'true') {
      try { frame.contentWindow.postMessage({ type: 'honolys-desk', paused: true }, window.location.origin); } catch (error) { /* rien */ }
    }
  });
})();
