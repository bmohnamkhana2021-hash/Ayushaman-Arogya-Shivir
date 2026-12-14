(() => {
  'use strict';

  const SUPABASE_URL = 'https://kijqcmumynutyhodxjwo.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_3vIQeWE4irMp3ni9vSw7fg_2sgzjurY';
  const SUPABASE_TABLE = 'ayushman divas';

  const supabaseClient =
    window.supabase && typeof window.supabase.createClient === 'function'
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
      : null;

  const CENTRES = [
    'Amarabati',
    'Bagdanga',
    'Baliara New',
    'Baliara Old',
    'Bijoybati',
    'Bishalaxmipur',
    'Budhakhali',
    'Dakshin Chandanpiri',
    'Dakshin Chandranagar',
    'Dakshin Durgapur',
    'Dakshin Shibrampur',
    'Debnagar',
    'Debnibas',
    'Dwariknagar',
    'Fatikpur',
    'Ganeshnagar East',
    'Ganeshnagar West',
    'Haripur',
    'Iswaripur',
    'Kusumtala',
    'Maharajganj',
    'Moushuni 1st Gheri',
    'Namkhana I',
    'Namkhana II',
    'Nandabhanga',
    'Narayanpur Part',
    'Narayanpur PHC SC',
    'Patibunia',
    'Radhanagar',
    'Rajnagar',
    'Rajnagar Srinathgram I',
    'Rajnagar Srinathgram II',
    'Shibnagar Abad I',
    'Shibnagar Abad II',
    'Shibpur',
    'Uttar Chandanpiri',
    'Uttar Shibrampur'
  ];

  const FIELD_GROUPS = [
    {
      id: 'nis-birth-14w',
      pageIndex: 0,
      title: 'NIS: Birth & 6–14 Weeks',
      subtitle: 'BCG, OPV 0–3, Penta 1–3, IPV 1–3, Rotavirus 1–3 & PCV 1–2',
      fields: [
        'BCG',
        'OPV 0',
        'OPV 1',
        'OPV 2',
        'OPV 3',
        'Penta 1',
        'Penta 2',
        'Penta 3',
        'IPV 1',
        'IPV 2',
        'IPV 3',
        'Rotavirus 1',
        'Rotavirus 2',
        'Rotavirus 3',
        'PCV 1',
        'PCV 2'
      ]
    },
    {
      id: 'nis-9-24m',
      pageIndex: 1,
      title: 'NIS: 9–24 Months',
      subtitle: 'PCV Booster, MR 1–2, JE 1 & Booster, DPT 1st & OPV Booster',
      fields: [
        'PCV Booster',
        'MR 1',
        'JE 1',
        'MR 2',
        'JE Booster',
        'DPT 1st Booster',
        'OPV Booster'
      ]
    },
    {
      id: 'nis-5-16y-hpv',
      pageIndex: 2,
      title: 'NIS: 5–16 Years, Catch-up & HPV',
      subtitle: 'DPT5 (2nd Booster), Td10, Td16, DPT 1–3, >24m Booster & HPV',
      fields: [
        'DPT5 (2nd Booster)',
        'Td10',
        'Td16',
        'DPT 1',
        'DPT 2',
        'DPT 3',
        'DPT Booster after 24 months of age',
        'Identification of Eligible Girls for HPV Vaccination'
      ]
    }
  ];

  const TOTAL_PAGES = 4;
  const ALL_METRIC_FIELDS = FIELD_GROUPS.flatMap((group) => group.fields);

  const STORAGE_KEYS = {
    DRAFT: 'aam_sc_immunization_draft_v1',
    PENDING: 'aam_sc_immunization_pending_v1'
  };

  let state = {
    currentStep: 0,
    selectedCentre: '',
    values: {},
    pendingQueue: [],
    isSubmitting: false
  };

  const els = {
    form: document.getElementById('immunizationForm'),
    stepCounterText: document.getElementById('stepCounterText'),
    progressFill: document.getElementById('progressFill'),
    stepPills: document.getElementById('stepPills'),
    pendingSyncBanner: document.getElementById('pendingSyncBanner'),
    pendingSyncCount: document.getElementById('pendingSyncCount'),
    syncPendingBtn: document.getElementById('syncPendingBtn'),
    openCentrePicker: document.getElementById('openCentrePicker'),
    selectedCentreDisplay: document.getElementById('selectedCentreDisplay'),
    facilityStatusChip: document.getElementById('facilityStatusChip'),
    centreInput: document.getElementById('centreInput'),
    centreError: document.getElementById('centreError'),
    reviewCentreName: document.getElementById('reviewCentreName'),
    reviewSectionsContainer: document.getElementById('reviewSectionsContainer'),
    bottomCentreLabel: document.getElementById('bottomCentreLabel'),
    totalDosesValue: document.getElementById('totalDosesValue'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    saveEntryBtn: document.getElementById('saveEntryBtn'),
    saveBtnLabel: document.getElementById('saveBtnLabel'),
    centreSheetBackdrop: document.getElementById('centreSheetBackdrop'),
    closeCentreSheet: document.getElementById('closeCentreSheet'),
    centreSearchInput: document.getElementById('centreSearchInput'),
    centreList: document.getElementById('centreList'),
    confirmModalBackdrop: document.getElementById('confirmModalBackdrop'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    confirmProceedBtn: document.getElementById('confirmProceedBtn'),
    submissionModalBackdrop: document.getElementById('submissionModalBackdrop'),
    submissionIcon: document.getElementById('submissionIcon'),
    submissionTitle: document.getElementById('submissionTitle'),
    submissionSubtitle: document.getElementById('submissionSubtitle'),
    submissionCentreName: document.getElementById('submissionCentreName'),
    submissionTotalCount: document.getElementById('submissionTotalCount'),
    submissionOkayBtn: document.getElementById('submissionOkayBtn'),
    toast: document.getElementById('toast')
  };

  let confirmCallback = null;
  let toastTimer = null;

  function init() {
    loadLocalState();
    if (state.currentStep > 0 && !state.selectedCentre) {
      state.currentStep = 0;
    }
    renderGroupPages();
    renderCentreList('');
    syncFacilityUI();
    updateStats();
    updatePendingBanner();
    renderStepUI();
    bindEvents();

    if (state.pendingQueue.length > 0 && navigator.onLine) {
      syncPendingQueue({ silent: true });
    }
  }

  function loadLocalState() {
    try {
      const rawPending = localStorage.getItem(STORAGE_KEYS.PENDING);
      if (rawPending) {
        const parsed = JSON.parse(rawPending);
        if (Array.isArray(parsed)) state.pendingQueue = parsed;
      }

      const rawDraft = localStorage.getItem(STORAGE_KEYS.DRAFT);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        if (draft && typeof draft === 'object') {
          state.selectedCentre = typeof draft.selectedCentre === 'string' ? draft.selectedCentre : '';
          state.values = draft.values && typeof draft.values === 'object' ? draft.values : {};
          const step = Number(draft.currentStep);
          if (Number.isInteger(step) && step >= 0 && step < TOTAL_PAGES) {
            state.currentStep = step;
          }
        }
      }
    } catch {
      // Ignore corrupt localStorage gracefully
    }
  }

  function persistDraft() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.DRAFT,
        JSON.stringify({
          currentStep: state.currentStep,
          selectedCentre: state.selectedCentre,
          values: state.values
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function persistPendingQueue() {
    try {
      localStorage.setItem(STORAGE_KEYS.PENDING, JSON.stringify(state.pendingQueue));
    } catch {
      // Ignore storage quota errors
    }
  }

  function updatePendingBanner() {
    const count = state.pendingQueue.length;
    els.pendingSyncCount.textContent = String(count);
    els.pendingSyncBanner.hidden = count === 0;
  }

  async function syncPendingQueue({ silent = false } = {}) {
    if (!supabaseClient || state.pendingQueue.length === 0) return;

    els.syncPendingBtn.disabled = true;
    const remaining = [];
    let syncedCount = 0;

    for (const payload of state.pendingQueue) {
      const { error } = await supabaseClient.from(SUPABASE_TABLE).insert([payload]);
      if (!error) {
        syncedCount += 1;
      } else {
        remaining.push(payload);
      }
    }

    state.pendingQueue = remaining;
    persistPendingQueue();
    updatePendingBanner();
    els.syncPendingBtn.disabled = false;

    if (!silent) {
      if (syncedCount > 0 && remaining.length === 0) {
        showToast(`Synced ${syncedCount} pending submission(s) to Supabase`);
      } else if (syncedCount > 0) {
        showToast(`Synced ${syncedCount}; ${remaining.length} still pending`);
      } else {
        showToast('Could not reach Supabase right now. Will retry when online.');
      }
    }
  }

  function renderGroupPages() {
    let globalIndex = 0;

    FIELD_GROUPS.forEach((group) => {
      const targetContainer =
        group.pageIndex === 0
          ? document.getElementById('nisPage0Mount')
          : document.querySelector(`.wizard-page[data-page="${group.pageIndex}"]`);
      if (!targetContainer) return;
      targetContainer.innerHTML = '';

      const toolbar = document.createElement('div');
      toolbar.className = 'page-toolbar';
      toolbar.innerHTML = `
        <div>
          <span class="section-kicker">Page ${group.pageIndex + 1} of ${TOTAL_PAGES}</span>
          <h2>${escapeHtml(group.title)}</h2>
        </div>
        <button type="button" class="zero-fill-btn" data-fill-group="${group.id}">Fill blanks = 0</button>
      `;

      const section = document.createElement('section');
      section.className = 'group-card';
      section.dataset.groupId = group.id;

      const header = document.createElement('div');
      header.className = 'group-header';
      header.innerHTML = `
        <div class="group-title-wrap">
          <h3>${escapeHtml(group.subtitle)}</h3>
          <p>${group.fields.length} indicator fields</p>
        </div>
        <span class="group-subtotal" data-group-subtotal="${group.id}">Subtotal: 0</span>
      `;

      const list = document.createElement('div');
      list.className = 'field-list';

      group.fields.forEach((name) => {
        globalIndex += 1;
        const index = globalIndex;
        const currentVal = state.values[name];
        const hasVal = currentVal !== undefined && currentVal !== '';

        const row = document.createElement('div');
        row.className = `field-row${hasVal ? ' has-value' : ''}`;
        row.dataset.field = name;

        const meta = document.createElement('div');
        meta.className = 'field-meta';
        meta.innerHTML = `
          <label class="field-label" for="input-${index}">${escapeHtml(name)}</label>
          <span class="field-index">Field ${index} of ${ALL_METRIC_FIELDS.length}</span>
        `;

        const stepper = document.createElement('div');
        stepper.className = 'stepper';

        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.className = 'step-btn';
        decBtn.setAttribute('aria-label', `Decrease ${name}`);
        decBtn.textContent = '−';

        const input = document.createElement('input');
        input.type = 'number';
        input.id = `input-${index}`;
        input.name = name;
        input.className = 'step-input';
        input.inputMode = 'numeric';
        input.pattern = '[0-9]*';
        input.min = '0';
        input.step = '1';
        input.placeholder = '0';
        input.value = hasVal ? String(currentVal) : '';

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.className = 'step-btn';
        incBtn.setAttribute('aria-label', `Increase ${name}`);
        incBtn.textContent = '+';

        decBtn.addEventListener('click', () => adjustFieldValue(name, -1, input, row));
        incBtn.addEventListener('click', () => adjustFieldValue(name, 1, input, row));
        input.addEventListener('input', () => handleDirectInput(name, input, row));
        input.addEventListener('focus', () => input.select());

        stepper.append(decBtn, input, incBtn);
        row.append(meta, stepper);
        list.appendChild(row);
      });

      toolbar.querySelector('[data-fill-group]').addEventListener('click', () => {
        fillGroupZeros(group);
      });

      section.append(header, list);
      targetContainer.append(toolbar, section);
    });

    updateGroupSubtotals();
  }

  function fillGroupZeros(group) {
    group.fields.forEach((field) => {
      if (state.values[field] === undefined || state.values[field] === '') {
        state.values[field] = 0;
      }
    });
    persistDraft();
    renderGroupPages();
    updateStats();
    showToast(`Filled blank fields in ${group.title} with 0`);
  }

  function renderReviewPage() {
    els.reviewCentreName.textContent = state.selectedCentre || '—';
    els.reviewSectionsContainer.innerHTML = '';

    FIELD_GROUPS.forEach((group) => {
      const groupSum = group.fields.reduce((acc, field) => {
        const val = Number(state.values[field]);
        return acc + (Number.isFinite(val) ? val : 0);
      }, 0);

      const card = document.createElement('section');
      card.className = 'review-card';

      const header = document.createElement('div');
      header.className = 'review-card-header';
      header.innerHTML = `
        <h3>${escapeHtml(group.title)}</h3>
        <div class="review-card-actions">
          <span class="review-subtotal-pill">Total: ${groupSum}</span>
          <button type="button" class="chip-action edit" data-edit-step="${group.pageIndex}">Edit</button>
        </div>
      `;

      const grid = document.createElement('div');
      grid.className = 'review-grid';

      group.fields.forEach((field) => {
        const raw = state.values[field];
        const numeric = raw !== undefined && raw !== '' ? Number(raw) : 0;
        const isLong = field.length > 22;

        const cell = document.createElement('div');
        cell.className = `review-cell${numeric > 0 ? ' non-zero' : ''}${isLong ? ' full-span' : ''}`;
        cell.innerHTML = `
          <span>${escapeHtml(field)}</span>
          <strong>${numeric}</strong>
        `;
        grid.appendChild(cell);
      });

      header.querySelector('[data-edit-step]').addEventListener('click', () => {
        goToStep(group.pageIndex);
      });

      card.append(header, grid);
      els.reviewSectionsContainer.appendChild(card);
    });
  }

  function sanitizeNonNegativeInt(raw) {
    if (raw === '' || raw === null || raw === undefined) return '';
    const num = Math.floor(Number(raw));
    if (!Number.isFinite(num) || num < 0) return 0;
    return num;
  }

  function handleDirectInput(fieldName, inputEl, rowEl) {
    const raw = inputEl.value.trim();
    if (raw === '') {
      delete state.values[fieldName];
      rowEl.classList.remove('has-value');
    } else {
      const clean = sanitizeNonNegativeInt(raw);
      state.values[fieldName] = clean;
      if (String(clean) !== inputEl.value) {
        inputEl.value = String(clean);
      }
      rowEl.classList.add('has-value');
    }
    persistDraft();
    updateStats();
  }

  function adjustFieldValue(fieldName, delta, inputEl, rowEl) {
    const current = state.values[fieldName] !== undefined && state.values[fieldName] !== ''
      ? Number(state.values[fieldName])
      : 0;
    const next = Math.max(0, current + delta);
    state.values[fieldName] = next;
    inputEl.value = String(next);
    rowEl.classList.add('has-value');
    persistDraft();
    updateStats();
  }

  function updateGroupSubtotals() {
    FIELD_GROUPS.forEach((group) => {
      const badge = document.querySelector(`[data-group-subtotal="${group.id}"]`);
      if (!badge) return;
      const sum = group.fields.reduce((acc, field) => {
        const val = Number(state.values[field]);
        return acc + (Number.isFinite(val) ? val : 0);
      }, 0);
      badge.textContent = `Subtotal: ${sum}`;
    });
  }

  function updateStats() {
    const totalDoses = ALL_METRIC_FIELDS.reduce((acc, field) => {
      const val = Number(state.values[field]);
      return acc + (Number.isFinite(val) ? val : 0);
    }, 0);

    els.totalDosesValue.textContent = String(totalDoses);
    if (!state.isSubmitting) {
      els.saveBtnLabel.textContent = 'Submit Entry';
    }
    updateGroupSubtotals();
  }

  function syncFacilityUI() {
    const hasCentre = Boolean(state.selectedCentre);
    els.centreInput.value = state.selectedCentre;
    els.selectedCentreDisplay.textContent = hasCentre
      ? state.selectedCentre
      : 'Tap to choose AAM / SC centre...';
    els.selectedCentreDisplay.classList.toggle('placeholder', !hasCentre);
    els.facilityStatusChip.textContent = hasCentre ? 'Selected' : 'Required';
    els.facilityStatusChip.classList.toggle('selected', hasCentre);
    els.bottomCentreLabel.textContent = hasCentre ? state.selectedCentre : 'No centre selected';

    if (hasCentre) {
      els.openCentrePicker.classList.remove('invalid');
      els.centreError.hidden = true;
    }
  }

  function renderStepUI() {
    const step = state.currentStep;

    document.querySelectorAll('.wizard-page').forEach((pageEl) => {
      const idx = Number(pageEl.dataset.page);
      pageEl.hidden = idx !== step;
    });

    els.stepCounterText.textContent = `Page ${step + 1} / ${TOTAL_PAGES}`;
    els.progressFill.style.width = `${((step + 1) / TOTAL_PAGES) * 100}%`;

    els.stepPills.querySelectorAll('.step-pill').forEach((pill) => {
      const idx = Number(pill.dataset.step);
      pill.classList.toggle('active', idx === step);
      pill.classList.toggle('completed', idx < step);
      if (idx === step) {
        pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    const isFirst = step === 0;
    const isLast = step === TOTAL_PAGES - 1;

    els.prevBtn.textContent = isFirst ? 'Clear' : '← Back';
    els.nextBtn.hidden = isLast;
    els.saveEntryBtn.hidden = !isLast;

    if (isLast) {
      renderReviewPage();
    }
  }

  function validateStepZero() {
    if (state.selectedCentre) return true;
    els.openCentrePicker.classList.add('invalid');
    els.centreError.hidden = false;
    els.openCentrePicker.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Please select Name of AAM/SC first.');
    return false;
  }

  function goToStep(targetStep) {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, targetStep));
    if (clamped > 0 && !validateStepZero()) {
      return;
    }
    state.currentStep = clamped;
    persistDraft();
    renderStepUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCentreList(query) {
    const q = query.trim().toLowerCase();
    const filtered = CENTRES.filter((c) => c.toLowerCase().includes(q));
    els.centreList.innerHTML = '';

    if (filtered.length === 0) {
      const li = document.createElement('li');
      li.className = 'muted-text';
      li.style.padding = '16px 8px';
      li.textContent = 'No matching AAM/SC centre found.';
      els.centreList.appendChild(li);
      return;
    }

    filtered.forEach((centre) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = state.selectedCentre === centre;
      btn.className = `centre-option${isSelected ? ' selected' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.innerHTML = `
        <span>${escapeHtml(centre)}</span>
        ${isSelected ? '<span class="check-mark" aria-hidden="true">✓</span>' : ''}
      `;
      btn.addEventListener('click', () => {
        state.selectedCentre = centre;
        persistDraft();
        syncFacilityUI();
        closeCentreSheet();
        renderCentreList(els.centreSearchInput.value);
      });
      li.appendChild(btn);
      els.centreList.appendChild(li);
    });
  }

  function openCentreSheet() {
    els.centreSheetBackdrop.hidden = false;
    els.openCentrePicker.setAttribute('aria-expanded', 'true');
    els.centreSearchInput.value = '';
    renderCentreList('');
    setTimeout(() => els.centreSearchInput.focus(), 60);
  }

  function closeCentreSheet() {
    els.centreSheetBackdrop.hidden = true;
    els.openCentrePicker.setAttribute('aria-expanded', 'false');
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (state.isSubmitting) return;

    if (!validateStepZero()) {
      goToStep(0);
      return;
    }

    const recordData = { 'Name of AAM/SC': state.selectedCentre };
    let submittedTotal = 0;
    ALL_METRIC_FIELDS.forEach((field) => {
      const val = sanitizeNonNegativeInt(state.values[field]);
      const numeric = val === '' ? 0 : val;
      recordData[field] = numeric;
      submittedTotal += numeric;
    });

    const submittedCentre = state.selectedCentre;
    state.isSubmitting = true;
    els.saveEntryBtn.disabled = true;
    els.saveBtnLabel.textContent = 'Submitting...';

    try {
      if (!supabaseClient) {
        state.pendingQueue.push(recordData);
        persistPendingQueue();
        updatePendingBanner();
        clearCurrentDraft();
        openSubmissionModal({
          centre: submittedCentre,
          total: submittedTotal,
          queued: true,
          subtitle: 'You appear to be offline. This report is saved on your phone and will sync automatically when connected.'
        });
        return;
      }

      const { error } = await supabaseClient.from(SUPABASE_TABLE).insert([recordData]);

      if (error) {
        state.pendingQueue.push(recordData);
        persistPendingQueue();
        updatePendingBanner();
        clearCurrentDraft();
        openSubmissionModal({
          centre: submittedCentre,
          total: submittedTotal,
          queued: true,
          subtitle: `Could not reach Supabase right now (${error.message}). Saved offline for automatic sync.`
        });
      } else {
        clearCurrentDraft();
        openSubmissionModal({
          centre: submittedCentre,
          total: submittedTotal,
          queued: false,
          subtitle: 'Your AAM/SC report has been recorded successfully.'
        });
        if (state.pendingQueue.length > 0) {
          syncPendingQueue({ silent: true });
        }
      }
    } finally {
      state.isSubmitting = false;
      els.saveEntryBtn.disabled = false;
      updateStats();
    }
  }

  function clearCurrentDraft() {
    state.currentStep = 0;
    state.selectedCentre = '';
    state.values = {};
    persistDraft();
    syncFacilityUI();
    renderGroupPages();
    updateStats();
    renderStepUI();
  }

  function openConfirmModal(title, message, onProceed) {
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    confirmCallback = onProceed;
    els.confirmModalBackdrop.hidden = false;
  }

  function closeConfirmModal() {
    els.confirmModalBackdrop.hidden = true;
    confirmCallback = null;
  }

  function openSubmissionModal({ centre, total, queued, subtitle }) {
    els.submissionIcon.classList.toggle('queued', Boolean(queued));
    els.submissionTitle.textContent = queued ? 'Saved Offline' : 'Submission Confirmed';
    els.submissionSubtitle.textContent = subtitle;
    els.submissionCentreName.textContent = centre;
    els.submissionTotalCount.textContent = String(total);
    els.submissionModalBackdrop.hidden = false;
    setTimeout(() => els.submissionOkayBtn.focus(), 50);
  }

  function closeSubmissionModal() {
    els.submissionModalBackdrop.hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3000);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function bindEvents() {
    els.openCentrePicker.addEventListener('click', openCentreSheet);
    els.closeCentreSheet.addEventListener('click', closeCentreSheet);
    els.centreSheetBackdrop.addEventListener('click', (e) => {
      if (e.target === els.centreSheetBackdrop) closeCentreSheet();
    });

    els.centreSearchInput.addEventListener('input', (e) => {
      renderCentreList(e.target.value);
    });

    els.stepPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.step-pill');
      if (!btn) return;
      goToStep(Number(btn.dataset.step));
    });

    document.querySelectorAll('[data-jump-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        goToStep(Number(btn.dataset.jumpStep));
      });
    });

    els.prevBtn.addEventListener('click', () => {
      if (state.currentStep === 0) {
        openConfirmModal(
          'Clear Current Form?',
          'This will clear the selected AAM/SC and all entered counts in the current draft.',
          () => {
            clearCurrentDraft();
            showToast('Form cleared');
          }
        );
      } else {
        goToStep(state.currentStep - 1);
      }
    });

    els.nextBtn.addEventListener('click', () => {
      goToStep(state.currentStep + 1);
    });

    els.form.addEventListener('submit', handleFormSubmit);
    els.syncPendingBtn.addEventListener('click', () => syncPendingQueue({ silent: false }));
    window.addEventListener('online', () => {
      if (state.pendingQueue.length > 0) {
        syncPendingQueue({ silent: false });
      }
    });

    els.confirmCancelBtn.addEventListener('click', closeConfirmModal);
    els.confirmModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.confirmModalBackdrop) closeConfirmModal();
    });
    els.confirmProceedBtn.addEventListener('click', () => {
      const cb = confirmCallback;
      closeConfirmModal();
      if (typeof cb === 'function') cb();
    });

    els.submissionOkayBtn.addEventListener('click', closeSubmissionModal);
    els.submissionModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.submissionModalBackdrop) closeSubmissionModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!els.centreSheetBackdrop.hidden) closeCentreSheet();
        if (!els.confirmModalBackdrop.hidden) closeConfirmModal();
        if (!els.submissionModalBackdrop.hidden) closeSubmissionModal();
      }
    });
  }

  init();
})();
