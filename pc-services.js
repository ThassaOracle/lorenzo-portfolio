(function () {
  'use strict';

  var doc = typeof document !== 'undefined' ? document : null;
  if (!doc) return;

  var PARTS = {
    psu: {
      title: 'Sviluppo web',
      lead: 'Realizzo siti vetrina responsive, applicazioni gestionali su misura e collegamenti tra strumenti.',
      code: '01',
      piece: 'Alimentatore',
      caption: "L'energia che alimenta il tuo progetto web.",
      examples: [
        'Sito vetrina responsive per presentare prodotti e servizi su qualsiasi dispositivo.',
        'Applicazione gestionale su misura per organizzare clienti, ordini e attività.',
        'Collegamento tra strumenti per far circolare i dati tra gestionale, email e fogli di calcolo.'
      ]
    },
    cpu: {
      title: 'Progetti AI',
      lead: 'Analizzo casi d’uso e limiti, prototipo assistenti su contenuti approvati e integro modelli nei tuoi flussi.',
      code: '02',
      piece: 'Processore',
      caption: 'La mente che analizza, prototipa e integra.',
      examples: [
        'Analisi del caso d’uso e dei limiti per capire dove l’AI porta valore reale.',
        'Prototipo di assistente che risponde solo su contenuti approvati dall’azienda.',
        'Integrazione di un modello di linguaggio nel tuo gestionale o sito esistente.'
      ]
    },
    ram: {
      title: 'Automazioni',
      lead: 'Sincronizzo dati, genero notifiche e report e costruisco flussi di approvazione affidabili.',
      code: '03',
      piece: 'Memoria',
      caption: 'Processi, dati e strumenti sempre a portata.',
      examples: [
        'Sincronizzazione dei dati tra due sistemi per evitare doppi inserimenti.',
        'Notifiche e report automatici inviati via email o chat a intervalli regolari.',
        'Flussi di approvazione con passaggi e responsabili chiaramente definiti.'
      ]
    },
    ssd: {
      title: 'Consulenza IT',
      lead: 'Analizzo l’infrastruttura, configuro NAS e server e verifico backup e ripristini.',
      code: '04',
      piece: 'Archiviazione',
      caption: 'Sistemi, NAS e backup: i tuoi dati al sicuro.',
      examples: [
        'Analisi dell’infrastruttura per individuare colli di bottiglia e punti di rischio.',
        'Configurazione di NAS e server per condividere dati e servizi in sicurezza.',
        'Verifica dei backup e prova di ripristino per assicurarsi che i dati siano recuperabili.'
      ]
    },
    gpu: {
      title: 'Grafica e video',
      lead: 'In collaborazione con un professionista esterno realizzo identità visiva e materiali, contenuti social e montaggio video.',
      code: '05',
      piece: 'Scheda grafica',
      caption: 'Identità visiva e video, in collaborazione con un professionista esterno.',
      examples: [
        'Identità visiva e materiali coerenti: logo, palette e template riutilizzabili.',
        'Contenuti social pianificati e prodotti per mantenere una presenza costante.',
        'Montaggio video di clip e registrazioni in un contenuto pronto da pubblicare.'
      ]
    }
  };

  var dialog = doc.querySelector('#pc-service-dialog');
  if (!dialog || typeof dialog.showModal !== 'function' || typeof dialog.close !== 'function') return;

  var partButtons = Array.prototype.slice.call(doc.querySelectorAll('[data-pc-part]'));
  var componentButtons = Array.prototype.slice.call(doc.querySelectorAll('.pc-part[data-pc-part]'));
  var board = doc.querySelector('.pc-board');
  var status = doc.querySelector('.pc-selection-status');
  var services = doc.querySelector('#servizi');
  var closeButtons = Array.prototype.slice.call(dialog.querySelectorAll('[data-pc-close]'));
  var briefButtons = Array.prototype.slice.call(dialog.querySelectorAll('[data-pc-brief]'));

  var DEFAULT_STATUS = 'Da cosa partiamo?';
  var SELECT_DELAY = 420;

  var lastFocused = null;
  var skipRestore = false;
  var pendingTimer = null;
  var pendingToken = 0;
  var activeKey = null;

  function find(selector) {
    return dialog.querySelector(selector) || doc.querySelector(selector);
  }

  function setText(selector, value) {
    var el = find(selector);
    if (el) el.textContent = value;
  }

  function focusEl(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches && el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function getGroupButtons(btn) {
    var group = closest(btn, '.pc-service-menu, .pc-board');
    if (!group) return null;
    return Array.prototype.slice.call(group.querySelectorAll('[data-pc-part]'));
  }

  function clearPendingTimer() {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  }

  function clearSelectionVisual() {
    if (board) {
      board.classList.remove('is-selecting');
      board.removeAttribute('aria-busy');
    }
    componentButtons.forEach(function (btn) {
      btn.classList.remove('is-selecting');
    });
    if (status) status.textContent = DEFAULT_STATUS;
  }

  function resetSelection() {
    pendingToken += 1;
    clearPendingTimer();
    clearSelectionVisual();
    activeKey = null;
  }

  function cancelSelection() {
    if (pendingTimer !== null || (!dialog.open && board && board.classList.contains('is-selecting'))) {
      resetSelection();
    }
  }

  function setSelection(key) {
    componentButtons.forEach(function (btn) {
      btn.classList.toggle('is-selecting', btn.getAttribute('data-pc-part') === key);
    });
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  function open(key, opener) {
    var data = Object.prototype.hasOwnProperty.call(PARTS, key) ? PARTS[key] : null;
    if (!data) return;

    skipRestore = false;
    activeKey = key;
    lastFocused = opener || doc.activeElement || null;

    setText('#pc-dialog-title', data.title);
    setText('#pc-dialog-lead', data.lead);
    setText('[data-pc-brief]', 'Parliamo di ' + data.title);
    setText('[data-pc-code]', data.code);
    setText('[data-pc-piece]', data.piece);
    setText('[data-pc-caption]', data.caption);

    var exampleEls = dialog.querySelectorAll('[data-pc-example]');
    for (var i = 0; i < exampleEls.length && i < data.examples.length; i += 1) {
      exampleEls[i].textContent = data.examples[i];
    }

    dialog.setAttribute('data-part', key);
    dialog.classList.add('is-opening');

    try {
      if (!dialog.open) dialog.showModal();
    } catch (err) {
      dialog.classList.remove('is-opening');
      resetSelection();
      throw err;
    }

    if (board) board.removeAttribute('aria-busy');

    focusEl(closeButtons.length ? closeButtons[0] : dialog);
  }

  function choose(key, btn) {
    if (!Object.prototype.hasOwnProperty.call(PARTS, key)) return;

    clearPendingTimer();
    var token = ++pendingToken;
    activeKey = key;

    if (board) {
      board.classList.add('is-selecting');
      board.setAttribute('aria-busy', 'true');
    }
    setSelection(key);
    if (status) status.textContent = 'Scopri ' + PARTS[key].title;

    var delay = prefersReducedMotion() ? 0 : SELECT_DELAY;
    pendingTimer = window.setTimeout(function () {
      if (token !== pendingToken) return;
      pendingTimer = null;
      open(key, btn);
    }, delay);
  }

  function handleClose() {
    resetSelection();
    dialog.classList.remove('is-opening');

    var target = lastFocused;
    lastFocused = null;

    if (skipRestore) {
      skipRestore = false;
      return;
    }

    if (target && target.isConnected !== false && typeof target.focus === 'function') {
      focusEl(target);
    }
  }

  doc.addEventListener('click', function (event) {
    var cancelBtn = closest(event.target, '[data-pc-close], [data-pc-cancel]');
    if (cancelBtn) {
      cancelSelection();
      if (cancelBtn.hasAttribute('data-pc-cancel') && dialog.contains(cancelBtn) && dialog.open) closeDialog();
    }

    var btn = closest(event.target, '[data-pc-part]');
    if (!btn) return;
    choose(btn.getAttribute('data-pc-part'), btn);
  });

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') cancelSelection();
  });

  function onFeedScroll() {
    if (pendingTimer === null || !services) return;
    var viewportHeight = window.innerHeight || doc.documentElement.clientHeight || 0;
    var rect = services.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= viewportHeight) cancelSelection();
  }

  (doc.getElementById('main') || window).addEventListener('scroll', onFeedScroll, { passive: true });

  closeButtons.forEach(function (btn) {
    btn.addEventListener('click', closeDialog);
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) closeDialog();
  });

  briefButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var restoreTarget = lastFocused;
      var currentKey = dialog.getAttribute('data-part') || activeKey;
      var serviceTitle = Object.prototype.hasOwnProperty.call(PARTS, currentKey) ? PARTS[currentKey].title : '';
      var goal = doc.querySelector('#brief-goal');
      if (goal && serviceTitle) {
        if (typeof goal.value === 'string' && goal.value === '') goal.value = serviceTitle;
        else if (typeof goal.value !== 'string' && !goal.textContent) goal.textContent = serviceTitle;
      }
      skipRestore = true;
      closeDialog();
      var openBrief = doc.querySelector('[data-open-brief]');
      if (openBrief && typeof openBrief.click === 'function') openBrief.click();
      var briefDialog = doc.querySelector('#brief-dialog');
      if (briefDialog && restoreTarget && typeof briefDialog.addEventListener === 'function') {
        briefDialog.addEventListener('close', function () {
          if (restoreTarget.isConnected !== false && typeof restoreTarget.focus === 'function') {
            focusEl(restoreTarget);
          }
        }, { once: true });
      }
    });
  });

  dialog.addEventListener('close', handleClose);

  dialog.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') cancelSelection();
    event.stopPropagation();
  });

  partButtons.forEach(function (btn, index) {
    btn.addEventListener('keydown', function (event) {
      var key = event.key;
      var direction = 0;

      if (key === 'ArrowRight' || key === 'ArrowDown') direction = 1;
      else if (key === 'ArrowLeft' || key === 'ArrowUp') direction = -1;
      else return;

      event.preventDefault();
      event.stopPropagation();

      var groupButtons = getGroupButtons(btn);
      if (!groupButtons || !groupButtons.length) return;
      var index = groupButtons.indexOf(btn);
      if (index < 0) return;
      var next = (index + direction + groupButtons.length) % groupButtons.length;
      focusEl(groupButtons[next]);
    });
  });

  function setHighlight(key, on) {
    partButtons.forEach(function (btn) {
      if (btn.getAttribute('data-pc-part') === key) {
        btn.classList.toggle('is-highlighted', on);
      }
    });
  }

  partButtons.forEach(function (btn) {
    var key = btn.getAttribute('data-pc-part');
    btn.addEventListener('pointerenter', function () {
      setHighlight(key, true);
    });
    btn.addEventListener('pointerleave', function () {
      setHighlight(key, false);
    });
    btn.addEventListener('focus', function () {
      setHighlight(key, true);
    });
    btn.addEventListener('blur', function () {
      setHighlight(key, false);
    });
  });
})();
