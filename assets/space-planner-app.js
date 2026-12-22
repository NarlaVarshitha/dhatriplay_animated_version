/* Dhatri Play — Create Your Own Space Application Controller (Fixed 3-Column Studio) */
(function () {
  'use strict';

  var DP = window.DPData;
  if (!DP) return;

  var state = {
    leftTab: 'filters', // 'filters' | 'layouts'
    rightTab: 'catalog', // 'catalog' | 'inlayout'
    spaceId: 'schools',
    lengthFt: 50,
    widthFt: 35,
    unit: 'ft',
    ageId: 'all',
    focusId: 'balanced',
    surfaceId: 'epdm',
    suggestedLayouts: [],
    activeLayoutId: 'balanced',
    activeLayoutName: 'Balanced Signature',
    items: [],
    selectedUid: null,
    activeCat: 'recommended',
    search: '',
    showSafetyZones: true,
    showGrid: true,
    showKids: false,
    showLabels: true,
    animateMotion: true,
    autoTour: false,
    panMode: false,
    isFullscreen: false,
    orgName: '',
    city: '',
    notes: '',
    history: [],
    future: []
  };

  var planner3D = null;
  var introTimer = null;
  var chipTimers = [];

  function $(id) { return document.getElementById(id); }

  function fmtDim(ftVal) {
    if (state.unit === 'm') return (ftVal * 0.3048).toFixed(1) + ' m';
    return Math.round(ftVal) + ' ft';
  }

  function fmtArea(sqFt) {
    if (state.unit === 'm') return Math.round(sqFt * 0.0929).toLocaleString('en-IN') + ' m²';
    return Math.round(sqFt).toLocaleString('en-IN') + ' sq.ft';
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function cloneItems(arr) {
    return arr.map(function (it) {
      return { uid: it.uid, productId: it.productId, x: it.x, z: it.z, rot: it.rot || 0 };
    });
  }

  function pushHistory() {
    state.history.push({ items: cloneItems(state.items), lengthFt: state.lengthFt, widthFt: state.widthFt });
    if (state.history.length > 30) state.history.shift();
    state.future = [];
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    var undoBtn = $('btn-undo'), redoBtn = $('btn-redo');
    if (undoBtn) undoBtn.disabled = state.history.length === 0;
    if (redoBtn) redoBtn.disabled = state.future.length === 0;
  }

  /* =========================================================
     TOAST NOTIFICATIONS
     ========================================================= */
  function showToast(msg, type) {
    var wrap = $('dp-toast-container');
    if (!wrap) return;
    var el = document.createElement('div');
    var palette = {
      ok: 'bg-primary text-on-primary border border-primary-hover',
      warn: 'bg-orange-accent text-on-orange-accent border border-orange-accent',
      error: 'bg-error text-on-error border border-error'
    }[type || 'ok'];
    var icon = type === 'warn' ? 'warning' : (type === 'error' ? 'error' : 'check_circle');
    el.className = 'dp-toast inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-label ' + palette;
    el.innerHTML = '<span class="material-symbols-outlined" style="font-size:17px" aria-hidden="true">' + icon + '</span><span>' + escapeHtml(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('dp-toast-out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
    }, 2600);
  }

  /* =========================================================
     CINEMATIC INTRO SPLASH CONTROLLER
     ========================================================= */
  function clearIntroTimers() {
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    chipTimers.forEach(function (t) { clearTimeout(t); });
    chipTimers = [];
  }

  function runIntroChipSequence() {
    var c1 = $('intro-chip-1'), c2 = $('intro-chip-2'), c3 = $('intro-chip-3');
    [c1, c2, c3].forEach(function (c) { if (c) c.classList.remove('is-lit'); });
    if (c1) c1.classList.add('is-lit');
    chipTimers.push(setTimeout(function () { if (c2) c2.classList.add('is-lit'); }, 1100));
    chipTimers.push(setTimeout(function () { if (c3) c3.classList.add('is-lit'); }, 2250));
  }

  function dismissIntro() {
    clearIntroTimers();
    var overlay = $('dp-intro-overlay');
    if (overlay) overlay.classList.add('dp-intro-exit');
    if (planner3D) {
      setTimeout(function () {
        planner3D.resize();
        planner3D.fitCamera('iso', true);
      }, 180);
    }
  }

  function playIntro() {
    var overlay = $('dp-intro-overlay');
    if (!overlay) return;
    clearIntroTimers();
    overlay.classList.remove('dp-intro-exit');
    var anims = overlay.querySelectorAll('.dp-iso-pop, .dp-draw-line, .dp-intro-step-text, .dp-intro-progress-fill');
    anims.forEach(function (el) {
      el.style.animation = 'none';
      void el.offsetHeight;
      el.style.animation = '';
    });
    runIntroChipSequence();
    introTimer = setTimeout(dismissIntro, 5000);
  }

  /* =========================================================
     PANEL TAB SWITCHING (LEFT: Filters/Layouts, RIGHT: Catalogue/In Layout)
     ========================================================= */
  function setLeftTab(tab) {
    state.leftTab = tab;
    var fBtn = $('left-tab-filters'), lBtn = $('left-tab-layouts');
    var fPan = $('left-panel-filters'), lPan = $('left-panel-layouts');
    if (tab === 'filters') {
      fBtn.classList.add('is-active'); fBtn.classList.remove('text-white/85');
      lBtn.classList.remove('is-active'); lBtn.classList.add('text-white/85');
      fPan.classList.remove('hidden'); lPan.classList.add('hidden');
    } else {
      lBtn.classList.add('is-active'); lBtn.classList.remove('text-white/85');
      fBtn.classList.remove('is-active'); fBtn.classList.add('text-white/85');
      lPan.classList.remove('hidden'); fPan.classList.add('hidden');
      renderLayoutSuggestions();
    }
  }

  function setRightTab(tab) {
    state.rightTab = tab;
    var cBtn = $('right-tab-catalog'), iBtn = $('right-tab-inlayout');
    var cCtrl = $('catalog-filter-controls'), cList = $('prod-catalog-list'), iWrap = $('active-items-wrap');
    if (tab === 'catalog') {
      cBtn.className = 'py-1.5 rounded-md bg-primary text-white text-[11px] font-label transition-colors';
      iBtn.className = 'py-1.5 rounded-md text-text-muted hover:text-primary text-[11px] font-label transition-colors';
      cCtrl.classList.remove('hidden'); cList.classList.remove('hidden'); iWrap.classList.add('hidden');
      renderProductList();
    } else {
      iBtn.className = 'py-1.5 rounded-md bg-primary text-white text-[11px] font-label transition-colors';
      cBtn.className = 'py-1.5 rounded-md text-text-muted hover:text-primary text-[11px] font-label transition-colors';
      cCtrl.classList.add('hidden'); cList.classList.add('hidden'); iWrap.classList.remove('hidden');
      renderActiveItemsList();
    }
  }

  /* =========================================================
     3D ENGINE BRIDGE + METRICS + SINGLE WHATSAPP QUOTE SYNC
     ========================================================= */
  function sync3D(extra) {
    var metrics = DP.analyzeLayout(state.items, state.lengthFt, state.widthFt);
    if (planner3D) {
      var patch = {
        lengthFt: state.lengthFt,
        widthFt: state.widthFt,
        unit: state.unit,
        surfaceId: state.surfaceId,
        showSafetyZones: state.showSafetyZones,
        showGrid: state.showGrid,
        showKids: state.showKids,
        showLabels: state.showLabels,
        animateMotion: state.animateMotion,
        selectedUid: state.selectedUid,
        conflicts: metrics.conflicts,
        items: state.items
      };
      if (extra) Object.assign(patch, extra);
      planner3D.setState(patch);
    }
    updateMetricsUI(metrics);
    updateSelectedToolbar();
    updateQuoteAction(metrics);
    return metrics;
  }

  function updateMetricsUI(metrics) {
    if (!metrics) metrics = DP.analyzeLayout(state.items, state.lengthFt, state.widthFt);
    var grouped = DP.summarizeItems(state.items);
    var totalUnits = state.items.length;
    var totalTypes = grouped.length;
    var pct = Math.min(100, metrics.safePct);

    var bar = $('util-bar'), badge = $('util-badge'), pctLabel = $('util-pct');
    var alertBanner = $('viewport-conflict-banner');

    if (bar) {
      bar.style.width = pct + '%';
      bar.classList.remove('bg-success', 'bg-secondary', 'bg-orange-accent', 'bg-error', 'dp-meter-striped');
      if (metrics.status === 'overfit') bar.classList.add('bg-error', 'dp-meter-striped');
      else if (metrics.status === 'congested') bar.classList.add('bg-orange-accent', 'dp-meter-striped');
      else if (metrics.status === 'optimal') bar.classList.add('bg-secondary');
      else bar.classList.add('bg-success');
    }

    if (badge) {
      badge.textContent = metrics.statusLabel;
      badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-label whitespace-nowrap ' + (
        metrics.status === 'overfit' ? 'bg-error text-on-error' :
        metrics.status === 'congested' ? 'bg-yellow-tint text-on-yellow-tint border border-orange-accent/50' :
        metrics.status === 'optimal' ? 'bg-primary-tint text-primary' :
        'bg-[#E6F4EE] text-success'
      );
    }

    if (pctLabel) pctLabel.textContent = metrics.safePct + '%';
    if ($('stat-units')) $('stat-units').textContent = totalUnits;
    if ($('stat-types')) $('stat-types').textContent = totalTypes;
    if ($('stat-cap')) $('stat-cap').textContent = '~' + metrics.totalCapacity;
    if ($('stat-site')) $('stat-site').textContent = state.unit === 'm'
      ? (state.lengthFt * 0.3048).toFixed(0) + '×' + (state.widthFt * 0.3048).toFixed(0) + ' m'
      : state.lengthFt + '×' + state.widthFt + ' ft';
    if ($('inlayout-count-badge')) $('inlayout-count-badge').textContent = totalUnits;

    if (alertBanner) {
      if (metrics.hasHardConflict) {
        alertBanner.classList.remove('hidden');
        alertBanner.className = 'absolute bottom-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-error text-on-error text-xs font-label shadow-lg flex items-center gap-1.5 dp-shake whitespace-nowrap';
        alertBanner.innerHTML = '<span class="material-symbols-outlined" style="font-size:16px">warning</span><span>Overlapping / Out of Bounds! Drag apart or Auto-Arrange.</span>';
      } else if (metrics.status === 'congested') {
        alertBanner.classList.remove('hidden');
        alertBanner.className = 'absolute bottom-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-orange-accent text-on-orange-accent text-xs font-label shadow-lg flex items-center gap-1.5 whitespace-nowrap';
        alertBanner.innerHTML = '<span class="material-symbols-outlined" style="font-size:16px">info</span><span>Tight Safety Clearance (' + metrics.safePct + '%). Consider expanding site.</span>';
      } else {
        alertBanner.classList.add('hidden');
      }
    }
  }

  function updateSelectedToolbar() {
    var bar = $('selected-toolbar');
    if (!bar) return;
    var item = state.items.find(function (it) { return it.uid === state.selectedUid; });
    if (!item) { bar.classList.add('hidden'); return; }
    var p = DP.PRODUCTS_MAP[item.productId];
    if (!p) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    $('sel-title').textContent = p.title;
    $('sel-dim').textContent = 'Approx. ' + p.w + ' × ' + p.d + ' ft • ' + p.age;
  }

  // Always keep the SINGLE WhatsApp quote button synced with final live state
  function updateQuoteAction(metrics) {
    var msg = DP.buildQuoteMessage(state);
    var url = DP.buildWhatsAppUrl(msg);
    var cta = $('wa-quote-cta');
    if (cta) cta.href = url;

    if ($('quote-summary-line')) {
      var sp = DP.SPACES.find(function (s) { return s.id === state.spaceId; }) || DP.SPACES[0];
      var grouped = DP.summarizeItems(state.items);
      $('quote-summary-line').textContent =
        sp.shortLabel + ' • ' + fmtDim(state.lengthFt) + ' × ' + fmtDim(state.widthFt) +
        ' • ' + state.items.length + ' unit' + (state.items.length === 1 ? '' : 's') +
        ' • ' + grouped.length + ' type' + (grouped.length === 1 ? '' : 's') +
        ' • ' + (metrics ? metrics.safePct : 0) + '% used';
    }
  }

  /* =========================================================
     LEFT PANEL: REQUIREMENTS & SUGGESTED 3D LAYOUTS
     ========================================================= */
  function renderFilters() {
    var spaceGrid = $('space-type-grid');
    if (spaceGrid) {
      spaceGrid.innerHTML = DP.SPACES.map(function (s) {
        var active = s.id === state.spaceId ? ' is-selected' : '';
        return '<button type="button" data-space="' + s.id + '" class="dp-choice-card text-left p-2 rounded-xl border border-border-subtle bg-surface flex items-center gap-2' + active + '">' +
          '<span class="w-7 h-7 rounded-lg bg-primary-tint text-primary flex items-center justify-center shrink-0"><span class="material-symbols-outlined" style="font-size:16px">' + s.icon + '</span></span>' +
          '<span class="font-label text-[11px] text-primary leading-tight truncate">' + escapeHtml(s.shortLabel) + '</span>' +
        '</button>';
      }).join('');
      spaceGrid.querySelectorAll('[data-space]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = btn.getAttribute('data-space');
          var sp = DP.SPACES.find(function (x) { return x.id === sid; });
          if (!sp) return;
          state.spaceId = sid;
          state.lengthFt = sp.defaultL;
          state.widthFt = sp.defaultW;
          state.ageId = sp.defaultAge;
          state.surfaceId = sp.defaultSurface;
          state.focusId = sp.defaultFocus;
          syncDimensionInputs();
          renderFilters();
          state.suggestedLayouts = DP.generateLayouts(state);
          var first = state.suggestedLayouts[0];
          state.activeLayoutId = first.id;
          state.activeLayoutName = first.name;
          state.items = cloneItems(first.items);
          state.selectedUid = null;
          sync3D();
          renderProductList();
          renderActiveItemsList();
          planner3D.fitCamera('iso', true);
          showToast('Updated 3D space for ' + sp.shortLabel, 'ok');
        });
      });
    }

    var ageWrap = $('age-group-wrap');
    if (ageWrap) {
      ageWrap.innerHTML = DP.AGE_GROUPS.map(function (a) {
        var sel = a.id === state.ageId;
        return '<button type="button" data-age="' + a.id + '" class="px-2.5 py-1 rounded-full text-[11px] font-label border transition-colors ' +
          (sel ? 'bg-primary text-on-primary border-primary shadow-sm' : 'bg-surface text-on-surface border-border-subtle hover:border-secondary') + '">' +
          escapeHtml(a.label) + '</button>';
      }).join('');
      ageWrap.querySelectorAll('[data-age]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.ageId = btn.getAttribute('data-age');
          renderFilters();
        });
      });
    }

    var surfWrap = $('surface-grid');
    if (surfWrap) {
      surfWrap.innerHTML = DP.SURFACES.map(function (sf) {
        var sel = sf.id === state.surfaceId ? ' is-selected' : '';
        return '<button type="button" data-surface="' + sf.id + '" class="dp-choice-card text-left p-2 rounded-xl border border-border-subtle bg-surface flex items-center gap-2' + sel + '">' +
          '<span class="w-5 h-5 rounded-full shrink-0 border border-black/10 shadow-inner" style="background:linear-gradient(135deg,' + sf.swatch + ' 50%,' + sf.secondary + ' 100%)"></span>' +
          '<span class="font-label text-[11px] text-primary leading-tight truncate">' + escapeHtml(sf.label) + '</span>' +
        '</button>';
      }).join('');
      surfWrap.querySelectorAll('[data-surface]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.surfaceId = btn.getAttribute('data-surface');
          renderFilters();
          sync3D();
        });
      });
    }

    var focusWrap = $('focus-grid');
    if (focusWrap) {
      focusWrap.innerHTML = DP.PLAY_FOCUSES.map(function (f) {
        var sel = f.id === state.focusId ? ' is-selected' : '';
        return '<button type="button" data-focus="' + f.id + '" class="dp-choice-card text-left p-2 rounded-xl border border-border-subtle bg-surface flex items-center gap-2' + sel + '">' +
          '<span class="material-symbols-outlined text-secondary shrink-0" style="font-size:17px">' + f.icon + '</span>' +
          '<span class="min-w-0"><span class="block font-label text-[11px] text-primary leading-tight">' + escapeHtml(f.label) + '</span>' +
          '<span class="block text-[10px] text-text-muted leading-tight truncate">' + escapeHtml(f.desc) + '</span></span>' +
        '</button>';
      }).join('');
      focusWrap.querySelectorAll('[data-focus]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.focusId = btn.getAttribute('data-focus');
          renderFilters();
        });
      });
    }

    syncDimensionInputs();
  }

  function syncDimensionInputs() {
    var lRange = $('dim-length-range'), wRange = $('dim-width-range');
    var lNum = $('dim-length-num'), wNum = $('dim-width-num');
    if (lRange) lRange.value = state.lengthFt;
    if (wRange) wRange.value = state.widthFt;
    if (lNum) lNum.value = state.unit === 'm' ? (state.lengthFt * 0.3048).toFixed(1) : state.lengthFt;
    if (wNum) wNum.value = state.unit === 'm' ? (state.widthFt * 0.3048).toFixed(1) : state.widthFt;
    if ($('dim-area-readout')) $('dim-area-readout').textContent = fmtArea(state.lengthFt * state.widthFt);
    document.querySelectorAll('.unit-label').forEach(function (el) { el.textContent = state.unit; });
    document.querySelectorAll('[data-unit-btn]').forEach(function (btn) {
      var u = btn.getAttribute('data-unit-btn');
      btn.className = 'px-2 py-0.5 rounded text-[11px] font-label transition-colors ' +
        (u === state.unit ? 'bg-primary text-on-primary' : 'text-text-muted hover:text-primary');
    });
  }

  function generateAndShowSuggestions() {
    state.suggestedLayouts = DP.generateLayouts(state);
    var top = state.suggestedLayouts[0];
    if (top) {
      state.activeLayoutId = top.id;
      state.activeLayoutName = top.name;
      state.items = cloneItems(top.items);
      state.selectedUid = null;
      state.history = [];
      state.future = [];
      updateHistoryButtons();
    }
    setLeftTab('layouts');
    sync3D();
    renderProductList();
    renderActiveItemsList();
    if (planner3D) planner3D.fitCamera('iso', true);
    showToast('Generated 3 smart 3D layouts!', 'ok');
  }

  function renderLayoutSuggestions() {
    var list = $('layouts-list');
    if (!list) return;
    var sp = DP.SPACES.find(function (s) { return s.id === state.spaceId; }) || DP.SPACES[0];
    if ($('step2-subtitle')) {
      $('step2-subtitle').textContent = sp.shortLabel + ' • ' + fmtDim(state.lengthFt) + ' × ' + fmtDim(state.widthFt);
    }

    list.innerHTML = state.suggestedLayouts.map(function (lay) {
      var sel = lay.id === state.activeLayoutId ? ' is-selected' : '';
      var m = lay.metrics;
      var grouped = DP.summarizeItems(lay.items);
      var thumbs = grouped.slice(0, 4).map(function (g) {
        return '<img src="' + g.product.img + '" alt="" class="w-8 h-8 rounded object-contain bg-white border border-border-subtle">';
      }).join('');
      var more = grouped.length > 4 ? '<span class="w-8 h-8 rounded bg-surface-container text-primary text-[10px] font-label flex items-center justify-center">+' + (grouped.length - 4) + '</span>' : '';
      var badgeCls = lay.badge === 'Best Match' ? 'bg-orange-accent text-on-orange-accent' : 'bg-primary-tint text-primary';

      return '<div data-layout-id="' + lay.id + '" role="button" tabindex="0" class="dp-layout-card cursor-pointer rounded-xl border border-border-subtle bg-surface p-3 flex flex-col gap-2' + sel + '">' +
        '<div class="flex items-start justify-between gap-2">' +
          '<h3 class="font-headline text-xs font-bold text-primary leading-tight">' + escapeHtml(lay.name) + '</h3>' +
          '<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-label ' + badgeCls + '">' + escapeHtml(lay.badge) + '</span>' +
        '</div>' +
        '<p class="text-[11px] text-text-muted leading-snug">' + escapeHtml(lay.tagline) + '</p>' +
        '<div class="flex items-center gap-1">' + thumbs + more + '</div>' +
        '<div class="grid grid-cols-3 gap-1 pt-2 border-t border-border-subtle text-center text-[10px]">' +
          '<div><strong class="block text-xs text-primary">' + lay.items.length + '</strong>Units</div>' +
          '<div><strong class="block text-xs text-secondary">' + m.safePct + '%</strong>Used</div>' +
          '<div><strong class="block text-xs text-success">~' + m.totalCapacity + '</strong>Kids</div>' +
        '</div>' +
      '</div>';
    }).join('');

    list.querySelectorAll('[data-layout-id]').forEach(function (card) {
      function selectIt() {
        var id = card.getAttribute('data-layout-id');
        var lay = state.suggestedLayouts.find(function (l) { return l.id === id; });
        if (!lay) return;
        pushHistory();
        state.activeLayoutId = lay.id;
        state.activeLayoutName = lay.name;
        state.items = cloneItems(lay.items);
        state.selectedUid = null;
        renderLayoutSuggestions();
        sync3D();
        renderProductList();
        renderActiveItemsList();
        showToast('Applied ' + lay.name + ' layout', 'ok');
      }
      card.addEventListener('click', selectIt);
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectIt(); } });
    });
  }

  /* =========================================================
     RIGHT PANEL: INDEPENDENTLY SCROLLABLE PRODUCT CATALOGUE
     ========================================================= */
  function countByProduct(productId) {
    var c = 0;
    state.items.forEach(function (it) { if (it.productId === productId) c++; });
    return c;
  }

  function renderCategoryTabs() {
    var wrap = $('prod-cat-tabs');
    if (!wrap) return;
    wrap.innerHTML = DP.CATEGORIES.map(function (c) {
      var active = c.key === state.activeCat;
      var short = c.label.replace(/\s*\(\d+\)/, '');
      return '<button type="button" data-cat="' + c.key + '" class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-label border transition-colors ' +
        (active ? 'bg-primary text-on-primary border-primary' : 'bg-white text-text-muted border-border-subtle hover:border-secondary hover:text-primary') + '">' +
        escapeHtml(short) + '</button>';
    }).join('');
    wrap.querySelectorAll('[data-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCat = btn.getAttribute('data-cat');
        renderCategoryTabs();
        renderProductList();
      });
    });
  }

  function getFilteredProducts() {
    var q = (state.search || '').trim().toLowerCase();
    var sp = DP.SPACES.find(function (s) { return s.id === state.spaceId; }) || DP.SPACES[0];
    var arr = DP.PRODUCTS.filter(function (p) {
      if (state.activeCat === 'recommended') {
        if (p.spaces.indexOf(state.spaceId) === -1) return false;
      } else if (state.activeCat !== 'all') {
        if (p.categoryKey !== state.activeCat) return false;
      }
      if (q && p.title.toLowerCase().indexOf(q) === -1 && p.category.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    if (state.activeCat === 'recommended') {
      arr.sort(function (a, b) {
        var ia = sp.preferredCats.indexOf(a.categoryKey);
        var ib = sp.preferredCats.indexOf(b.categoryKey);
        if (ia !== ib) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        return a.id.localeCompare(b.id);
      });
    }
    return arr;
  }

  function renderProductList() {
    renderCategoryTabs();
    var grid = $('prod-catalog-list');
    if (!grid) return;
    var list = getFilteredProducts();

    if ($('prod-result-count')) {
      $('prod-result-count').textContent = list.length + ' existing product' + (list.length === 1 ? '' : 's');
    }

    if (list.length === 0) {
      grid.innerHTML = '<div class="text-center py-8 text-text-muted text-xs">No matching products found.</div>';
      return;
    }

    grid.innerHTML = list.map(function (p) {
      var qty = countByProduct(p.id);
      var inLay = qty > 0 ? ' in-layout' : '';
      return '<div class="dp-prod-card rounded-xl border border-border-subtle bg-surface p-2 flex items-center gap-2.5' + inLay + '">' +
        '<button type="button" data-preview="' + p.id + '" title="Inspect details" class="w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-white border border-border-subtle flex items-center justify-center">' +
          '<img src="' + p.img + '" alt="' + escapeHtml(p.title) + '" loading="lazy" class="w-full h-full object-contain">' +
        '</button>' +
        '<div class="flex-1 min-w-0">' +
          '<h4 class="font-headline text-[12px] font-bold text-primary leading-tight truncate">' + escapeHtml(p.title) + '</h4>' +
          '<p class="text-[10px] text-secondary font-label mt-0.5 truncate">' + escapeHtml(p.category) + ' • ' + escapeHtml(p.age) + '</p>' +
          '<p class="text-[10px] text-text-muted">Approx. ' + p.w + '×' + p.d + ' ft</p>' +
          '<div class="mt-1.5 flex items-center justify-between gap-2">' +
            (qty > 0
              ? '<div class="inline-flex items-center rounded-lg border border-primary bg-white overflow-hidden">' +
                  '<button type="button" data-dec="' + p.id + '" aria-label="Remove one" class="w-6 h-6 flex items-center justify-center text-primary hover:bg-primary-tint font-bold text-sm">−</button>' +
                  '<span class="w-6 text-center text-[11px] font-label text-primary tabular-nums">' + qty + '</span>' +
                  '<button type="button" data-inc="' + p.id + '" aria-label="Add one more" class="w-6 h-6 flex items-center justify-center bg-primary text-white hover:bg-primary-hover font-bold text-sm">+</button>' +
                '</div>'
              : '<button type="button" data-inc="' + p.id + '" class="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-orange-accent text-on-orange-accent font-label text-[11px] hover:opacity-90">' +
                  '<span class="material-symbols-outlined" style="font-size:14px">add</span><span>Add</span>' +
                '</button>'
            ) +
            '<button type="button" data-preview="' + p.id + '" class="text-[10px] text-secondary hover:text-primary font-label underline">Specs</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    grid.querySelectorAll('[data-inc]').forEach(function (btn) {
      btn.addEventListener('click', function () { attemptAddProduct(btn.getAttribute('data-inc')); });
    });
    grid.querySelectorAll('[data-dec]').forEach(function (btn) {
      btn.addEventListener('click', function () { removeOneProduct(btn.getAttribute('data-dec')); });
    });
    grid.querySelectorAll('[data-preview]').forEach(function (btn) {
      btn.addEventListener('click', function () { openProductModal(btn.getAttribute('data-preview')); });
    });
  }

  function renderActiveItemsList() {
    var wrap = $('active-items-list');
    if (!wrap) return;
    var grouped = DP.summarizeItems(state.items);
    if (grouped.length === 0) {
      wrap.innerHTML = '<div class="text-center py-8 text-text-muted text-xs">No equipment added yet. Switch to Catalogue to add real Dhatri Play products!</div>';
      return;
    }
    wrap.innerHTML = grouped.map(function (g) {
      var p = g.product;
      return '<div class="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-border-subtle">' +
        '<img src="' + p.img + '" alt="" class="w-11 h-11 rounded-lg object-contain bg-white border border-border-subtle shrink-0">' +
        '<div class="flex-1 min-w-0">' +
          '<div class="font-headline text-[12px] font-bold text-primary truncate">' + escapeHtml(p.title) + '</div>' +
          '<div class="text-[10px] text-text-muted">Approx. ' + p.w + '×' + p.d + ' ft • Total ' + Math.round(p.footprintArea * g.qty) + ' sq.ft</div>' +
        '</div>' +
        '<div class="inline-flex items-center rounded-lg border border-border-subtle bg-surface-subtle shrink-0">' +
          '<button type="button" data-qdec="' + p.id + '" class="w-6 h-6 text-primary hover:bg-primary-tint font-bold text-sm">−</button>' +
          '<span class="w-5 text-center text-[11px] font-label text-primary">' + g.qty + '</span>' +
          '<button type="button" data-qinc="' + p.id + '" class="w-6 h-6 text-primary hover:bg-primary-tint font-bold text-sm">+</button>' +
        '</div>' +
      '</div>';
    }).join('');
    wrap.querySelectorAll('[data-qinc]').forEach(function (b) {
      b.addEventListener('click', function () { attemptAddProduct(b.getAttribute('data-qinc')); });
    });
    wrap.querySelectorAll('[data-qdec]').forEach(function (b) {
      b.addEventListener('click', function () { removeOneProduct(b.getAttribute('data-qdec')); });
    });
  }

  /* =========================================================
     ADD / REMOVE WITH CONGESTION & OVERFIT POPUP
     ========================================================= */
  function attemptAddProduct(productId) {
    var p = DP.PRODUCTS_MAP[productId];
    if (!p) return;
    var check = DP.evaluateAddition(p, state.items, state.lengthFt, state.widthFt);

    if (check.verdict === 'ok') {
      commitAddProduct(p, check.slot);
      showToast('Added ' + p.title, 'ok');
    } else {
      openCongestionModal(p, check);
    }
  }

  function commitAddProduct(p, slot) {
    pushHistory();
    var uid = DP.nextUid();
    state.items.push({
      uid: uid,
      productId: p.id,
      x: slot ? slot.x : 0,
      z: slot ? slot.z : 0,
      rot: slot ? slot.rot : 0
    });
    state.selectedUid = uid;
    sync3D();
    renderProductList();
    renderActiveItemsList();
  }

  function removeOneProduct(productId) {
    for (var i = state.items.length - 1; i >= 0; i--) {
      if (state.items[i].productId === productId) {
        pushHistory();
        var removed = state.items.splice(i, 1)[0];
        if (state.selectedUid === removed.uid) state.selectedUid = null;
        var p = DP.PRODUCTS_MAP[productId];
        sync3D();
        renderProductList();
        renderActiveItemsList();
        showToast('Removed ' + (p ? p.title : 'item'), 'ok');
        return;
      }
    }
  }

  function openCongestionModal(product, check) {
    var modal = $('congestion-modal');
    if (!modal) return;
    var isHard = check.verdict === 'overfit';

    $('cong-icon-wrap').className = 'w-11 h-11 rounded-full flex items-center justify-center shrink-0 dp-shake ' +
      (isHard ? 'bg-error/10 text-error' : 'bg-yellow-tint text-orange-accent');
    $('cong-icon').textContent = isHard ? 'block' : 'warning';
    $('cong-title').textContent = isHard ? 'This Layout Would Be Overfitted!' : 'Space Would Feel Congested';
    $('cong-badge').textContent = isHard ? 'OVERFIT ALERT' : 'CONGESTION WARNING';
    $('cong-badge').className = 'px-2.5 py-0.5 rounded-full text-[10px] font-label uppercase ' +
      (isHard ? 'bg-error text-on-error' : 'bg-orange-accent text-on-orange-accent');

    $('cong-message').textContent = check.reason;
    $('cong-prod-img').src = product.img;
    $('cong-prod-name').textContent = product.title;
    $('cong-prod-dim').textContent = 'Approx. ' + product.w + ' × ' + product.d + ' ft (Safety Zone: ' + product.safeW + ' × ' + product.safeD + ' ft)';
    $('cong-curr-pct').textContent = check.current.safePct + '%';
    $('cong-next-pct').textContent = check.projectedSafePct + '%';
    $('cong-site-size').textContent = fmtDim(state.lengthFt) + ' × ' + fmtDim(state.widthFt);

    var expandBtn = $('cong-expand-btn');
    expandBtn.textContent = 'Expand Space to ' + fmtDim(check.suggestedL) + ' × ' + fmtDim(check.suggestedW) + ' & Add';
    expandBtn.onclick = function () {
      pushHistory();
      state.lengthFt = Math.min(120, Math.max(state.lengthFt, check.suggestedL));
      state.widthFt = Math.min(100, Math.max(state.widthFt, check.suggestedW));
      syncDimensionInputs();
      var slot = DP.findBestSlot(product, state.items, state.lengthFt, state.widthFt, true) || { x: 0, z: 0, rot: 0 };
      state.items.push({ uid: DP.nextUid(), productId: product.id, x: slot.x, z: slot.z, rot: slot.rot });
      state.selectedUid = state.items[state.items.length - 1].uid;
      closeCongestionModal();
      sync3D();
      renderProductList();
      renderActiveItemsList();
      planner3D.fitCamera('iso', true);
      showToast('Expanded site & added ' + product.title, 'ok');
    };

    $('cong-anyway-btn').onclick = function () {
      var slot = check.slot || { x: +(Math.random() * 6 - 3).toFixed(1), z: +(Math.random() * 6 - 3).toFixed(1), rot: 0 };
      closeCongestionModal();
      commitAddProduct(product, slot);
      showToast(product.title + ' added (tight fit flagged)', 'warn');
    };

    var altWrap = $('cong-alt-wrap');
    if (check.alternative && check.alternative.id !== product.id) {
      altWrap.classList.remove('hidden');
      $('cong-alt-name').textContent = check.alternative.title + ' (Approx. ' + check.alternative.w + ' × ' + check.alternative.d + ' ft)';
      $('cong-alt-btn').onclick = function () {
        closeCongestionModal();
        attemptAddProduct(check.alternative.id);
      };
    } else {
      altWrap.classList.add('hidden');
    }

    modal.classList.remove('hidden');
  }

  function closeCongestionModal() {
    var m = $('congestion-modal');
    if (m) m.classList.add('hidden');
  }

  /* =========================================================
     PRODUCT SPEC QUICK-VIEW MODAL
     ========================================================= */
  function openProductModal(productId) {
    var p = DP.PRODUCTS_MAP[productId];
    if (!p) return;
    $('spec-modal-cat').textContent = p.category;
    $('spec-modal-title').textContent = p.title;
    $('spec-modal-img').src = p.img;
    $('spec-modal-desc').textContent = p.desc;
    $('spec-modal-age').textContent = p.age;
    $('spec-modal-footprint').textContent = 'Approx. ' + p.w + ' × ' + p.d + ' ft (' + p.footprintArea + ' sq.ft)';
    $('spec-modal-safe').textContent = 'Approx. ' + p.safeW + ' × ' + p.safeD + ' ft (' + p.safeArea + ' sq.ft)';
    $('spec-modal-cap').textContent = '~' + p.capacity + ' children simultaneously';
    $('spec-modal-add-btn').onclick = function () {
      $('product-spec-modal').classList.add('hidden');
      attemptAddProduct(p.id);
    };
    $('product-spec-modal').classList.remove('hidden');
  }

  /* =========================================================
     FULLSCREEN TOGGLE (WITH CLEAN CSS FALLBACK)
     ========================================================= */
  function setFullscreenUI(on) {
    state.isFullscreen = on;
    var icon = $('fullscreen-icon'), label = $('fullscreen-label');
    if (icon) icon.textContent = on ? 'fullscreen_exit' : 'fullscreen';
    if (label) label.textContent = on ? 'Exit' : 'Fullscreen';
    if (planner3D) setTimeout(function () { planner3D.resize(); }, 80);
  }

  function toggleFullscreen() {
    var card = $('viewport-shell-card');
    if (!card) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
      return;
    }
    if (card.classList.contains('dp-viewport-fullscreen')) {
      card.classList.remove('dp-viewport-fullscreen');
      setFullscreenUI(false);
      return;
    }
    if (card.requestFullscreen) {
      card.requestFullscreen().then(function () {
        setFullscreenUI(true);
      }).catch(function () {
        card.classList.add('dp-viewport-fullscreen');
        setFullscreenUI(true);
      });
    } else {
      card.classList.add('dp-viewport-fullscreen');
      setFullscreenUI(true);
    }
  }

  /* =========================================================
     BOOTSTRAP
     ========================================================= */
  function init() {
    var vp = $('dp-3d-viewport');
    planner3D = new window.SpacePlanner3D(vp, {
      onSelect: function (uid) {
        state.selectedUid = uid;
        updateSelectedToolbar();
      },
      onMoveLive: function (uid, x, z) {
        var it = state.items.find(function (i) { return i.uid === uid; });
        if (it) {
          it.x = x; it.z = z;
          var m = DP.analyzeLayout(state.items, state.lengthFt, state.widthFt);
          planner3D.setState({ conflicts: m.conflicts });
          updateMetricsUI(m);
        }
      },
      onMoveEnd: function (uid, x, z) {
        pushHistory();
        var it = state.items.find(function (i) { return i.uid === uid; });
        if (it) { it.x = x; it.z = z; }
        sync3D();
      },
      onHover: function (uid, px, py) {
        var tip = $('dp-3d-tooltip');
        if (!tip) return;
        if (!uid) { tip.classList.add('hidden'); return; }
        var it = state.items.find(function (i) { return i.uid === uid; });
        var p = it ? DP.PRODUCTS_MAP[it.productId] : null;
        if (!p) { tip.classList.add('hidden'); return; }
        tip.style.left = px + 'px';
        tip.style.top = py + 'px';
        tip.innerHTML = '<strong>' + escapeHtml(p.title) + '</strong><br><span class="opacity-80">Approx. ' + p.w + '×' + p.d + ' ft • Drag to move</span>';
        tip.classList.remove('hidden');
      },
      onTourChange: function (on) {
        state.autoTour = on;
        var b = $('cam-tour-btn');
        if (b) b.classList.toggle('is-on', on);
      }
    });

    if (planner3D.useFallback2D && $('render-mode-badge')) {
      $('render-mode-badge').textContent = '2D PLAN';
    }

    // Seed initial live 3D layout
    renderFilters();
    state.suggestedLayouts = DP.generateLayouts(state);
    var seed = state.suggestedLayouts[0];
    state.activeLayoutId = seed.id;
    state.activeLayoutName = seed.name;
    state.items = cloneItems(seed.items);
    sync3D();
    renderLayoutSuggestions();
    renderProductList();
    renderActiveItemsList();
    updateHistoryButtons();

    // Intro splash
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      dismissIntro();
    } else {
      runIntroChipSequence();
      introTimer = setTimeout(dismissIntro, 5000);
    }
    if ($('intro-skip-btn')) $('intro-skip-btn').addEventListener('click', dismissIntro);
    if ($('intro-start-btn')) $('intro-start-btn').addEventListener('click', dismissIntro);
    if ($('btn-replay-intro')) $('btn-replay-intro').addEventListener('click', playIntro);

    // Tabs
    if ($('left-tab-filters')) $('left-tab-filters').addEventListener('click', function () { setLeftTab('filters'); });
    if ($('left-tab-layouts')) $('left-tab-layouts').addEventListener('click', function () { setLeftTab('layouts'); });
    if ($('right-tab-catalog')) $('right-tab-catalog').addEventListener('click', function () { setRightTab('catalog'); });
    if ($('right-tab-inlayout')) $('right-tab-inlayout').addEventListener('click', function () { setRightTab('inlayout'); });

    if ($('btn-generate-layouts')) $('btn-generate-layouts').addEventListener('click', generateAndShowSuggestions);
    if ($('btn-start-blank')) $('btn-start-blank').addEventListener('click', function () {
      pushHistory();
      state.activeLayoutId = 'custom';
      state.activeLayoutName = 'Custom Blank Layout';
      state.items = [];
      state.selectedUid = null;
      sync3D();
      renderProductList();
      renderActiveItemsList();
      showToast('Started blank space — add equipment from the right!', 'ok');
    });

    // Dimensions
    function onDimChange() { syncDimensionInputs(); sync3D(); }
    if ($('dim-length-range')) $('dim-length-range').addEventListener('input', function (e) { state.lengthFt = +e.target.value; onDimChange(); });
    if ($('dim-width-range')) $('dim-width-range').addEventListener('input', function (e) { state.widthFt = +e.target.value; onDimChange(); });
    if ($('dim-length-num')) $('dim-length-num').addEventListener('change', function (e) {
      var val = parseFloat(e.target.value);
      if (!isNaN(val)) {
        state.lengthFt = Math.round(Math.max(16, Math.min(120, state.unit === 'm' ? val / 0.3048 : val)));
        onDimChange();
      }
    });
    if ($('dim-width-num')) $('dim-width-num').addEventListener('change', function (e) {
      var val = parseFloat(e.target.value);
      if (!isNaN(val)) {
        state.widthFt = Math.round(Math.max(14, Math.min(100, state.unit === 'm' ? val / 0.3048 : val)));
        onDimChange();
      }
    });
    document.querySelectorAll('[data-quick-size]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-quick-size').split('x');
        state.lengthFt = +parts[0]; state.widthFt = +parts[1];
        onDimChange();
        planner3D.fitCamera('iso', true);
      });
    });
    document.querySelectorAll('[data-unit-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.unit = btn.getAttribute('data-unit-btn');
        syncDimensionInputs(); sync3D();
        if (state.leftTab === 'layouts') renderLayoutSuggestions();
      });
    });

    // Product search
    if ($('prod-search')) {
      $('prod-search').addEventListener('input', function (e) {
        state.search = e.target.value;
        renderProductList();
      });
    }

    // 3D Controls (Rotate, Pan, Top, Front, Zoom In/Out, Reset, Tour, Fullscreen)
    document.querySelectorAll('[data-cam]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.panMode = false;
        state.autoTour = false;
        planner3D.setPanMode(false);
        planner3D.setAutoTour(false);
        planner3D.fitCamera(btn.getAttribute('data-cam'), true);
        document.querySelectorAll('[data-cam]').forEach(function (b) { b.classList.remove('is-on'); });
        btn.classList.add('is-on');
        if ($('cam-pan-btn')) $('cam-pan-btn').classList.remove('is-on');
        if ($('cam-tour-btn')) $('cam-tour-btn').classList.remove('is-on');
      });
    });
    if ($('cam-pan-btn')) $('cam-pan-btn').addEventListener('click', function () {
      state.panMode = !state.panMode;
      planner3D.setPanMode(state.panMode);
      this.classList.toggle('is-on', state.panMode);
      if ($('cam-orbit-btn')) $('cam-orbit-btn').classList.toggle('is-on', !state.panMode);
      showToast(state.panMode ? 'Pan mode enabled — drag to move camera' : 'Rotate mode enabled', 'ok');
    });
    if ($('cam-zoom-in')) $('cam-zoom-in').addEventListener('click', function () { planner3D.zoomBy(0.78); });
    if ($('cam-zoom-out')) $('cam-zoom-out').addEventListener('click', function () { planner3D.zoomBy(1.28); });
    if ($('cam-reset-btn')) $('cam-reset-btn').addEventListener('click', function () {
      state.panMode = false; state.autoTour = false;
      planner3D.resetView();
      if ($('cam-pan-btn')) $('cam-pan-btn').classList.remove('is-on');
      if ($('cam-tour-btn')) $('cam-tour-btn').classList.remove('is-on');
      if ($('cam-orbit-btn')) $('cam-orbit-btn').classList.add('is-on');
    });
    if ($('cam-tour-btn')) $('cam-tour-btn').addEventListener('click', function () {
      state.autoTour = !state.autoTour;
      planner3D.setAutoTour(state.autoTour);
      this.classList.toggle('is-on', state.autoTour);
    });
    if ($('btn-fullscreen')) $('btn-fullscreen').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', function () {
      setFullscreenUI(!!document.fullscreenElement);
    });

    // Scene toggles
    if ($('toggle-zones')) $('toggle-zones').addEventListener('click', function () {
      state.showSafetyZones = !state.showSafetyZones;
      this.classList.toggle('is-on', state.showSafetyZones); sync3D();
    });
    if ($('toggle-grid')) $('toggle-grid').addEventListener('click', function () {
      state.showGrid = !state.showGrid;
      this.classList.toggle('is-on', state.showGrid); sync3D();
    });
    if ($('toggle-kids')) $('toggle-kids').addEventListener('click', function () {
      state.showKids = !state.showKids;
      this.classList.toggle('is-on', state.showKids); sync3D();
    });
    if ($('toggle-motion')) $('toggle-motion').addEventListener('click', function () {
      state.animateMotion = !state.animateMotion;
      this.classList.toggle('is-on', state.animateMotion); sync3D();
    });

    // Selected unit floating bar
    if ($('sel-rotate')) $('sel-rotate').addEventListener('click', function () {
      var it = state.items.find(function (i) { return i.uid === state.selectedUid; });
      if (!it) return;
      pushHistory();
      it.rot = ((it.rot || 0) + 90) % 360;
      sync3D();
    });
    if ($('sel-dup')) $('sel-dup').addEventListener('click', function () {
      var it = state.items.find(function (i) { return i.uid === state.selectedUid; });
      if (it) attemptAddProduct(it.productId);
    });
    if ($('sel-del')) $('sel-del').addEventListener('click', function () {
      if (!state.selectedUid) return;
      pushHistory();
      state.items = state.items.filter(function (i) { return i.uid !== state.selectedUid; });
      state.selectedUid = null;
      sync3D(); renderProductList(); renderActiveItemsList();
      showToast('Removed selected unit', 'ok');
    });

    // History, Auto-Arrange, Snapshot, Clear
    if ($('btn-undo')) $('btn-undo').addEventListener('click', function () {
      if (!state.history.length) return;
      state.future.push({ items: cloneItems(state.items), lengthFt: state.lengthFt, widthFt: state.widthFt });
      var prev = state.history.pop();
      state.items = prev.items; state.lengthFt = prev.lengthFt; state.widthFt = prev.widthFt;
      state.selectedUid = null;
      syncDimensionInputs(); sync3D(); renderProductList(); renderActiveItemsList(); updateHistoryButtons();
    });
    if ($('btn-redo')) $('btn-redo').addEventListener('click', function () {
      if (!state.future.length) return;
      state.history.push({ items: cloneItems(state.items), lengthFt: state.lengthFt, widthFt: state.widthFt });
      var next = state.future.pop();
      state.items = next.items; state.lengthFt = next.lengthFt; state.widthFt = next.widthFt;
      state.selectedUid = null;
      syncDimensionInputs(); sync3D(); renderProductList(); renderActiveItemsList(); updateHistoryButtons();
    });
    if ($('btn-auto-arrange')) $('btn-auto-arrange').addEventListener('click', function () {
      if (!state.items.length) return;
      pushHistory();
      state.items = DP.autoArrange(state.items, state.lengthFt, state.widthFt);
      sync3D();
      showToast('Auto-arranged equipment cleanly!', 'ok');
    });
    if ($('btn-clear-all')) $('btn-clear-all').addEventListener('click', function () {
      if (!state.items.length) return;
      pushHistory();
      state.items = []; state.selectedUid = null; state.activeLayoutName = 'Custom Blank Layout';
      sync3D(); renderProductList(); renderActiveItemsList();
      showToast('Cleared layout canvas', 'ok');
    });
    if ($('btn-snapshot')) $('btn-snapshot').addEventListener('click', function () {
      var sp = DP.SPACES.find(function (s) { return s.id === state.spaceId; }) || DP.SPACES[0];
      var m = DP.analyzeLayout(state.items, state.lengthFt, state.widthFt);
      var meta = sp.label + ' • ' + fmtDim(state.lengthFt) + ' × ' + fmtDim(state.widthFt) + ' • ' + state.items.length + ' Units • ' + m.safePct + '% Used • WhatsApp: +91-7995949717';
      var a = document.createElement('a');
      a.download = 'DhatriPlay-3D-Layout-' + state.lengthFt + 'x' + state.widthFt + 'ft.png';
      a.href = planner3D.captureSnapshot(meta);
      a.click();
      showToast('Saved 3D snapshot PNG!', 'ok');
    });

    // Optional project fields synced live into the SINGLE WhatsApp button
    ['quote-org', 'quote-city', 'quote-notes'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (id === 'quote-org') state.orgName = el.value;
        if (id === 'quote-city') state.city = el.value;
        if (id === 'quote-notes') state.notes = el.value;
        updateQuoteAction(DP.analyzeLayout(state.items, state.lengthFt, state.widthFt));
      });
    });

    // Recompute exact live WhatsApp URL right on click to guarantee 100% accuracy!
    if ($('wa-quote-cta')) {
      $('wa-quote-cta').addEventListener('click', function () {
        this.href = DP.buildWhatsAppUrl(DP.buildQuoteMessage(state));
      });
    }

    // Modals close handlers
    if ($('cong-cancel-btn')) $('cong-cancel-btn').addEventListener('click', closeCongestionModal);
    if ($('cong-close-x')) $('cong-close-x').addEventListener('click', closeCongestionModal);
    if ($('congestion-modal')) $('congestion-modal').addEventListener('click', function (e) { if (e.target === this) closeCongestionModal(); });
    if ($('spec-modal-close')) $('spec-modal-close').addEventListener('click', function () { $('product-spec-modal').classList.add('hidden'); });
    if ($('product-spec-modal')) $('product-spec-modal').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });

    // Mobile hamburger menu
    var mobBtn = $('mobile-menu-btn'), mobNav = $('mobile-nav-drawer');
    if (mobBtn && mobNav) {
      mobBtn.addEventListener('click', function () {
        var open = mobNav.classList.toggle('hidden');
        mobBtn.setAttribute('aria-expanded', !open);
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeCongestionModal();
        if ($('product-spec-modal')) $('product-spec-modal').classList.add('hidden');
        var card = $('viewport-shell-card');
        if (card && card.classList.contains('dp-viewport-fullscreen')) {
          card.classList.remove('dp-viewport-fullscreen');
          setFullscreenUI(false);
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedUid && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        pushHistory();
        state.items = state.items.filter(function (i) { return i.uid !== state.selectedUid; });
        state.selectedUid = null;
        sync3D(); renderProductList(); renderActiveItemsList();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
