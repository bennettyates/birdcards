(() => {
  'use strict';

  const DECKS_KEY = 'birdcards.decks.v1';
  const LEGACY_DECK_KEY = 'birdcards.deck.v1';
  const SEARCH_LIMIT = 8;
  const SEARCH_DEBOUNCE_MS = 350;
  const SEARCH_TIMEOUT_MS = 15000;
  const AVES_TAXON_ID = 3;
  const SWIPE_THRESHOLD_PX = 45;
  const SCORE_SWIPE_THRESHOLD_PX = 60;
  const PHOTO_URL_TIMEOUT_MS = 15000;
  const CUSTOM_PHOTO_MAX_CHARS = 900000;
  const FEATURED_DECKS_MANIFEST_URL = './decks/index.json';
  const FEATURED_DECK_FETCH_TIMEOUT_MS = 20000;

  // View elements
  const viewBuild = document.getElementById('view-build');
  const viewQuiz = document.getElementById('view-quiz');

  // Deck management elements
  const deckTabs = document.getElementById('deck-tabs');
  const deckNameInput = document.getElementById('deck-name-input');
  const newDeckButton = document.getElementById('new-deck-button');
  const renameDeckButton = document.getElementById('rename-deck-button');
  const deleteDeckButton = document.getElementById('delete-deck-button');
  const exportDeckButton = document.getElementById('export-deck-button');
  const importDeckButton = document.getElementById('import-deck-button');
  const importDeckInput = document.getElementById('import-deck-input');
  const importDialog = document.getElementById('import-dialog');
  const importDialogClose = document.getElementById('import-dialog-close');
  const importDialogDone = document.getElementById('import-dialog-done');
  const importFromFileButton = document.getElementById('import-from-file-button');
  const newDeckDialogInput = document.getElementById('new-deck-dialog-input');
  const newDeckCreateButton = document.getElementById('new-deck-create-button');
  const importDialogStatus = document.getElementById('import-dialog-status');
  const featuredDecksList = document.getElementById('featured-decks-list');
  const featuredDecksStatus = document.getElementById('featured-decks-status');
  const deckEditDialog = document.getElementById('deck-edit-dialog');
  const deckEditDialogClose = document.getElementById('deck-edit-dialog-close');
  const deckEditCancelButton = document.getElementById('deck-edit-cancel-button');
  const deckEditNameInput = document.getElementById('deck-edit-name-input');
  const deckEditRenameButton = document.getElementById('deck-edit-rename-button');
  const deckEditDeleteButton = document.getElementById('deck-edit-delete-button');
  const deckEditStatus = document.getElementById('deck-edit-status');
  const addBirdDialog = document.getElementById('add-bird-dialog');
  const openAddBirdButton = document.getElementById('open-add-bird-button');
  const addBirdDialogClose = document.getElementById('add-bird-dialog-close');
  const toggleDeckListButton = document.getElementById('toggle-deck-list-button');
  const deckStatus = document.getElementById('deck-status');
  const deckCount = document.getElementById('deck-count');
  const deckList = document.getElementById('deck-list');
  const goQuizButton = document.getElementById('go-quiz-button');
  const backButton = document.getElementById('back-button');
  const emptyBuildButton = document.getElementById('empty-build-button');
  const quizEmpty = document.getElementById('quiz-empty');
  const quizStage = document.getElementById('quiz-stage');
  const quizHint = document.getElementById('quiz-hint');
  const answerPills = document.getElementById('answer-pills');
  const markMissedButton = document.getElementById('mark-missed');
  const scorePage = document.getElementById('score-page');
  const confetti = document.getElementById('confetti');
  const scoreBadge = document.getElementById('score-badge');
  const scoreTitle = document.getElementById('score-title');
  const scoreDeckName = document.getElementById('score-deck-name');
  const scorePercent = document.getElementById('score-percent');
  const scoreFraction = document.getElementById('score-fraction');
  const scoreMessage = document.getElementById('score-message');
  const scoreMissed = document.getElementById('score-missed');
  const scoreMissedList = document.getElementById('score-missed-list');
  const retryButton = document.getElementById('retry-button');
  const scoreBackButton = document.getElementById('score-back-button');

  // Search elements
  const searchInput = document.getElementById('search-input');
  const clearSearchButton = document.getElementById('clear-search');
  const searchStatus = document.getElementById('search-status');
  const searchResults = document.getElementById('search-results');

  // Flashcard elements
  const flashcard = document.getElementById('flashcard');
  const cardImage = document.getElementById('card-image');
  const cardPlaceholder = document.getElementById('card-placeholder');
  const cardCommonNameBack = document.getElementById('card-common-name-back');
  const cardScientificName = document.getElementById('card-scientific-name');
  const measureLength = document.getElementById('measure-length');
  const measureWingspan = document.getElementById('measure-wingspan');
  const measureWeight = document.getElementById('measure-weight');
  const idMarks = document.getElementById('id-marks');
  const cardAttribution = document.getElementById('card-attribution');
  const progress = document.getElementById('progress');

  // Edit bird dialog elements (Build mode only)
  const photoDialog = document.getElementById('photo-dialog');
  const photoDialogClose = document.getElementById('photo-dialog-close');
  const editBirdNameInput = document.getElementById('edit-bird-name');
  const editBirdScientificInput = document.getElementById('edit-bird-scientific');
  const editBirdLengthInput = document.getElementById('edit-bird-length');
  const editBirdWingspanInput = document.getElementById('edit-bird-wingspan');
  const editBirdWeightInput = document.getElementById('edit-bird-weight');
  const editBirdIdMarksInput = document.getElementById('edit-bird-id-marks');
  const photoPreview = document.getElementById('photo-preview');
  const photoPreviewEmpty = document.getElementById('photo-preview-empty');
  const photoUrlForm = document.getElementById('photo-url-form');
  const photoUrlInput = document.getElementById('photo-url-input');
  const photoUrlLoad = document.getElementById('photo-url-load');
  const photoFileInput = document.getElementById('photo-file-input');
  const photoCreditInput = document.getElementById('photo-credit-input');
  const photoDialogStatus = document.getElementById('photo-dialog-status');
  const photoSaveButton = document.getElementById('photo-save-button');
  const photoResetButton = document.getElementById('photo-reset-button');
  const photoCancelButton = document.getElementById('photo-cancel-button');

  /** @type {{decks: Array<{id: string, name: string, birds: Array<DeckBird>}>, activeDeckId: string}} */
  let state = loadState();
  /** @type {Array<SearchBird>} */
  let currentResults = [];
  let activeView = 'build';
  let currentIndex = 0;
  let isFlipped = false;
  let showScore = false;
  let searchTimer = null;
  let searchController = null;
  let activeSearchRequestId = 0;
  let lastSearchQuery = '';
  let lastFailedSearchQuery = '';
  let pendingSearchQuery = '';
  /** @type {Array<number>} */
  let quizOrderIds = [];

  // Swipe tracking
  let pointerStart = null;
  let suppressClick = false;

  // Custom photo dialog state
  let photoTarget = null;
  let pendingPhoto = null;
  let photoLoadToken = 0;
  let savingBirdEdits = false;

  // Featured deck import dialog state
  let featuredEntries = [];
  let featuredManifestToken = 0;
  let featuredImportingFile = null;
  const addedFeaturedFiles = new Set();

  // Edit deck (rename/delete) dialog state
  let editingDeckId = null;

  // Bird list in Birds in deck starts collapsed so Start quiz is immediately reachable
  let isDeckListOpen = false;

  // One-time quiz gesture hint
  const QUIZ_HINT_KEY = 'birdcards_quiz_hint_seen_v1';
  let quizHintSeen = false;
  try {
    quizHintSeen = localStorage.getItem(QUIZ_HINT_KEY) === '1';
  } catch (error) {
    quizHintSeen = false;
  }

  init();

  function init() {
    buildQuizOrder();
    clampIndex();
    showScore = false;
    bindEvents();
    renderAll();

    const initialQuery = searchInput.value.trim();
    if (initialQuery) {
      runSearch(initialQuery);
    } else {
      setStatus('', 'search');
    }

    // Catch late form-value restoration by mobile browsers after initial load
    window.setTimeout(syncSearchWithInput, 500);
    window.setTimeout(syncSearchWithInput, 1500);
  }

  function activeDeck() {
    return state.decks.find((deck) => deck.id === state.activeDeckId) || state.decks[0];
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  function buildQuizOrder(deck = activeDeck(), firstBirdId = null) {
    const ids = shuffle(deck.birds.map((bird) => bird.id));
    if (firstBirdId !== null && firstBirdId !== undefined) {
      const firstIndex = ids.indexOf(Number(firstBirdId));
      if (firstIndex > 0) {
        const [first] = ids.splice(firstIndex, 1);
        ids.unshift(first);
      }
    }
    quizOrderIds = ids;
  }

  function getQuizBirds(deck = activeDeck()) {
    const byId = new Map(deck.birds.map((bird) => [bird.id, bird]));
    return quizOrderIds.map((id) => byId.get(id)).filter(Boolean);
  }

  function currentQuizBird() {
    const birds = getQuizBirds();
    return birds[currentIndex] || null;
  }

  function shouldShowQuizHint() {
    if (quizHintSeen) return false;
    if (activeView !== 'quiz' || showScore) return false;
    return getQuizBirds().length > 0;
  }

  function markQuizHintSeen() {
    if (quizHintSeen) return;
    quizHintSeen = true;
    try {
      localStorage.setItem(QUIZ_HINT_KEY, '1');
    } catch (error) {
      // localStorage may be unavailable; keep in-memory state
    }
    if (quizHint) quizHint.hidden = true;
  }

  function renderQuizHint() {
    if (!quizHint) return;
    quizHint.hidden = !shouldShowQuizHint();
  }

  function bindEvents() {
    // Guard listeners so a missing element can never prevent search or decks from working
    const on = (target, type, handler, options) => {
      if (target) target.addEventListener(type, handler, options);
    };

    on(backButton, 'click', () => setView('build'));
    on(goQuizButton, 'click', () => startQuizRun());
    on(emptyBuildButton, 'click', () => setView('build'));
    on(retryButton, 'click', () => startQuizRun());
    on(scoreBackButton, 'click', () => setView('build'));

    on(markMissedButton, 'click', () => recordResult('missed'));

    on(deckTabs, 'click', (event) => {
      if (event.target.closest('.deck-tab-add')) {
        openImportDialog();
        return;
      }
      const editButton = event.target.closest('button[data-edit-deck-id]');
      if (editButton) {
        openDeckEditDialog(editButton.dataset.editDeckId);
        return;
      }
      const pill = event.target.closest('.deck-tab[data-deck-id]');
      if (!pill) return;
      selectDeck(pill.dataset.deckId);
    });

    on(newDeckButton, 'click', createDeckFromInput);
    on(exportDeckButton, 'click', exportActiveDeck);
    on(importDeckButton, 'click', openImportDialog);
    on(importDeckInput, 'change', onImportDeckFileChange);
    on(importDialogClose, 'click', closeImportDialog);
    on(importDialogDone, 'click', closeImportDialog);
    on(newDeckCreateButton, 'click', createDeckFromDialog);
    on(newDeckDialogInput, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        createDeckFromDialog();
      }
    });
    on(importFromFileButton, 'click', () => {
      closeImportDialog();
      if (importDeckInput) importDeckInput.click();
    });
    on(importDialog, 'click', (event) => {
      if (event.target === importDialog) closeImportDialog();
    });
    on(importDialog, 'close', () => {
      featuredManifestToken += 1;
      featuredImportingFile = null;
    });
    on(featuredDecksList, 'click', onFeaturedDecksClick);
    on(deckNameInput, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        renameActiveDeckFromInput();
      }
    });

    on(renameDeckButton, 'click', renameActiveDeckFromInput);

    on(deleteDeckButton, 'click', () => {
      const result = deleteDeckById(state.activeDeckId);
      if (result.ok) deckStatus.textContent = 'Deleted deck "' + result.name + '".';
    });

    on(deckEditDialogClose, 'click', closeDeckEditDialog);
    on(deckEditCancelButton, 'click', closeDeckEditDialog);
    on(deckEditRenameButton, 'click', renameDeckFromEditDialog);
    on(deckEditDeleteButton, 'click', deleteDeckFromEditDialog);
    on(deckEditNameInput, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        renameDeckFromEditDialog();
      }
    });
    on(deckEditDialog, 'click', (event) => {
      if (event.target === deckEditDialog) closeDeckEditDialog();
    });
    on(deckEditDialog, 'close', () => {
      editingDeckId = null;
    });

    on(searchInput, 'input', onSearchInput);
    on(searchInput, 'search', onSearchInput);
    on(searchInput, 'compositionend', onSearchInput);
    on(searchInput, 'focus', syncSearchWithInput);
    on(searchInput, 'click', syncSearchWithInput);
    on(searchInput, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        runSearchNow();
      }
    });
    on(clearSearchButton, 'click', clearSearch);
    on(window, 'pageshow', syncSearchWithInput);
    on(window, 'focus', syncSearchWithInput);
    on(window, 'online', syncSearchWithInput);
    on(document, 'visibilitychange', syncSearchWithInput);

    on(searchResults, 'click', onSearchResultsClick);
    on(deckList, 'click', onDeckListClick);
    on(toggleDeckListButton, 'click', toggleDeckList);
    on(openAddBirdButton, 'click', openAddBirdDialog);
    on(addBirdDialogClose, 'click', closeAddBirdDialog);
    on(addBirdDialog, 'click', (event) => {
      if (event.target === addBirdDialog) closeAddBirdDialog();
    });

    on(flashcard, 'click', (event) => {
      if (suppressClick) {
        suppressClick = false;
        event.preventDefault();
        return;
      }
      // Let interactive controls on the card back work without flipping
      if (event.target.closest('a, button, textarea, label, input')) return;
      toggleFlip();
    });

    on(flashcard, 'keydown', (event) => {
      if (event.target !== flashcard) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleFlip();
      }
    });

    // Pointer-based swipe (works for touch and mouse drag)
    on(flashcard, 'pointerdown', onPointerDown);
    on(flashcard, 'pointerup', onPointerEnd);
    on(flashcard, 'pointercancel', onPointerCancel);
    on(flashcard, 'pointerleave', (event) => {
      if (event.pointerType === 'mouse' && pointerStart && event.pointerId === pointerStart.pointerId) {
        onPointerEnd(event);
      }
    });

    // Edit bird dialog
    on(photoDialogClose, 'click', closeBirdDialog);
    on(photoCancelButton, 'click', closeBirdDialog);
    on(photoDialog, 'click', (event) => {
      if (event.target === photoDialog) closeBirdDialog();
    });
    on(photoDialog, 'close', () => {
      // Ignore a queued close event if the dialog has already been reopened
      if (photoDialog.open) return;
      photoLoadToken += 1;
      photoTarget = null;
      pendingPhoto = null;
    });
    on(photoUrlForm, 'submit', onPhotoUrlSubmit);
    on(photoUrlInput, 'input', () => {
      if (pendingPhoto && pendingPhoto.kind === 'url' && pendingPhoto.url !== photoUrlInput.value.trim()) {
        pendingPhoto = null;
        setPhotoDialogStatus('URL changed — tap Save changes to load and save it, or Preview to see it first.');
      }
    });
    on(photoFileInput, 'change', onPhotoFileChange);
    on(photoSaveButton, 'click', saveBirdEdits);
    on(photoResetButton, 'click', stageOriginalPhoto);

    // Keyboard navigation for convenience on desktop
    on(document, 'keydown', (event) => {
      if ((photoDialog && photoDialog.open) || (importDialog && importDialog.open) || (deckEditDialog && deckEditDialog.open) || (addBirdDialog && addBirdDialog.open)) return;
      if (activeView !== 'quiz' || showScore || shouldIgnoreGlobalKey(event)) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrevious();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        recordResult('correct');
      } else if (isFlipped && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        recordResult(event.key === 'ArrowUp' ? 'correct' : 'missed');
      }
    });
  }

  function shouldIgnoreGlobalKey(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a';
  }

  function setView(view) {
    activeView = view;
    const isBuild = view === 'build';
    viewBuild.hidden = !isBuild;
    viewQuiz.hidden = isBuild;
    document.body.classList.toggle('quiz-active', !isBuild);
    if (!isBuild) {
      renderCard();
      if (!showScore) maybeLoadMeasurementsForCurrentCard();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startQuizRun(firstBirdId = null) {
    const deck = activeDeck();
    deck.results = {};
    deck.scoreVisible = false;
    buildQuizOrder(deck, firstBirdId);
    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    saveState();
    renderDeckList();
    setView('quiz');
  }

  function openAddBirdDialog() {
    if (!addBirdDialog || !searchInput) return;
    if (typeof addBirdDialog.showModal === 'function') {
      if (!addBirdDialog.open) addBirdDialog.showModal();
    } else {
      addBirdDialog.setAttribute('open', '');
    }
    addBirdDialog.scrollTop = 0;
    if (searchResults) renderSearchResults();
    addBirdDialog.focus();
  }

  function closeAddBirdDialog() {
    if (!addBirdDialog) return;
    if (typeof addBirdDialog.close === 'function' && addBirdDialog.open) {
      addBirdDialog.close();
    } else {
      addBirdDialog.removeAttribute('open');
    }
  }

  function selectDeck(deckId) {
    if (!state.decks.some((deck) => deck.id === deckId) || state.activeDeckId === deckId) return;
    state.activeDeckId = deckId;
    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    buildQuizOrder(activeDeck());
    saveState();
    renderAll();
    deckStatus.textContent = 'Selected "' + activeDeck().name + '".';
  }

  function createNewDeck(name) {
    const id = makeId('deck');
    state.decks.push({ id, name, birds: [] });
    state.activeDeckId = id;
    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    quizOrderIds = [];
    saveState();
    renderAll();
  }

  function createDeckFromInput() {
    if (!deckNameInput) return;
    const name = deckNameInput.value.trim();
    if (!name) {
      deckStatus.textContent = 'Type a name for your new deck.';
      deckNameInput.focus();
      return;
    }
    createNewDeck(name);
    deckStatus.textContent = 'Created deck "' + name + '".';
  }

  function createDeckFromDialog() {
    if (!newDeckDialogInput) return;
    const name = newDeckDialogInput.value.trim();
    if (!name) {
      setImportDialogStatus('Type a name for your new deck.', true);
      newDeckDialogInput.focus();
      return;
    }
    newDeckDialogInput.value = '';
    createNewDeck(name);
    closeImportDialog();
    deckStatus.textContent = 'Created deck "' + name + '".';
  }

  function renameActiveDeckFromInput() {
    if (!deckNameInput) return;
    const deck = activeDeck();
    const newName = deckNameInput.value.trim();
    if (!newName) {
      deckStatus.textContent = 'Type a name first, then tap Rename.';
      deckNameInput.focus();
      return;
    }
    deck.name = newName;
    saveState();
    renderDeckTabs();
    renderQuizHeader();
    deckStatus.textContent = 'Renamed deck to "' + newName + '".';
  }

  function openDeckEditDialog(deckId) {
    if (!deckEditDialog || !deckEditNameInput) return;
    const deck = state.decks.find((item) => item.id === deckId) || activeDeck();
    if (!deck) return;

    editingDeckId = deck.id;
    deckEditNameInput.value = deck.name;
    setDeckEditStatus('', false);
    if (deckEditDeleteButton) deckEditDeleteButton.disabled = state.decks.length <= 1;

    if (typeof deckEditDialog.showModal === 'function') {
      if (!deckEditDialog.open) deckEditDialog.showModal();
    } else {
      deckEditDialog.setAttribute('open', '');
    }
    deckEditDialog.focus();
  }

  function closeDeckEditDialog() {
    if (!deckEditDialog) return;
    if (typeof deckEditDialog.close === 'function' && deckEditDialog.open) {
      deckEditDialog.close();
    } else {
      deckEditDialog.removeAttribute('open');
    }
    editingDeckId = null;
  }

  function setDeckEditStatus(message, isError) {
    if (!deckEditStatus) return;
    deckEditStatus.textContent = message || '';
    deckEditStatus.classList.toggle('error', Boolean(isError));
  }

  function renameDeckFromEditDialog() {
    if (!deckEditNameInput) return;
    const deck = state.decks.find((item) => item.id === editingDeckId) || activeDeck();
    if (!deck) return;

    const newName = deckEditNameInput.value.trim();
    if (!newName) {
      setDeckEditStatus('Type a name first, then tap Rename.', true);
      deckEditNameInput.focus();
      return;
    }

    deck.name = newName;
    saveState();
    renderAll();
    closeDeckEditDialog();
    deckStatus.textContent = 'Renamed deck to "' + newName + '".';
  }

  function deleteDeckById(deckId) {
    if (state.decks.length <= 1) return { ok: false, reason: 'last' };
    const index = state.decks.findIndex((item) => item.id === deckId);
    if (index === -1) return { ok: false, reason: 'missing' };
    const deck = state.decks[index];
    const ok = window.confirm('Delete deck "' + deck.name + '" and its ' + deck.birds.length + ' bird' + (deck.birds.length === 1 ? '' : 's') + ' from this device?');
    if (!ok) return { ok: false, reason: 'cancelled' };

    const wasActive = state.activeDeckId === deck.id;
    state.decks.splice(index, 1);
    if (wasActive) {
      state.activeDeckId = state.decks[Math.min(index, state.decks.length - 1)].id;
      currentIndex = 0;
      isFlipped = false;
      quizOrderIds = [];
      showScore = false;
    }
    saveState();
    renderAll();
    return { ok: true, name: deck.name };
  }

  function deleteDeckFromEditDialog() {
    const targetId = editingDeckId || state.activeDeckId;
    if (state.decks.length <= 1) {
      setDeckEditStatus('At least one deck must remain. Create another deck before deleting this one.', true);
      return;
    }
    const result = deleteDeckById(targetId);
    if (!result.ok) return;
    closeDeckEditDialog();
    deckStatus.textContent = 'Deleted deck "' + result.name + '".';
  }

  function makeId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // Single-deck JSON export / import
  const DECK_EXPORT_FORMAT = 'birdcards-deck';

  function deckExportFilename(name) {
    const slug = String(name || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return (slug || 'bird-deck') + '.json';
  }

  function exportActiveDeck() {
    const deck = activeDeck();
    if (!deck) return;

    const birds = deck.birds.map((bird) => {
      const clean = {};
      for (const [key, value] of Object.entries(bird)) {
        if (key !== '_measurementsLoading' && value !== undefined) clean[key] = value;
      }
      return clean;
    });

    const payload = {
      format: DECK_EXPORT_FORMAT,
      version: 1,
      name: deck.name,
      birds
    };

    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const filename = deckExportFilename(deck.name);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      const count = deck.birds.length;
      setStatus('Exported "' + deck.name + '" (' + count + (count === 1 ? ' bird' : ' birds') + ') to ' + filename + '.', 'deck', false);
    } catch (error) {
      console.warn('Could not export deck:', error);
      setStatus('Could not export this deck. Please try again.', 'deck', true);
    }
  }

  function parseImportedDeck(text, sourceName) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error('that file is not valid JSON.');
    }

    let rawDeck = null;
    if (Array.isArray(data)) {
      rawDeck = { name: '', birds: data };
    } else if (data && typeof data === 'object') {
      if (data.deck && typeof data.deck === 'object' && Array.isArray(data.deck.birds)) {
        rawDeck = data.deck;
      } else if (Array.isArray(data.birds)) {
        rawDeck = data;
      }
    }

    if (!rawDeck) {
      throw new Error('no deck found. Expected a deck JSON file with a "birds" list.');
    }

    const rawName = typeof rawDeck.name === 'string' ? rawDeck.name.trim() : '';
    const fallbackName = sourceName ? String(sourceName).replace(/\.json$/i, '').trim() : '';
    const baseName = (rawName || fallbackName || 'Imported deck').slice(0, 40) || 'Imported deck';

    // Repair missing or duplicate bird IDs so edit/remove always target the right bird
    const usedIds = new Set();
    let nextFallbackId = -1;
    const cleanedBirds = [];
    for (const item of rawDeck.birds) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      let id = Number(item.id);
      if (!Number.isFinite(id) || id === 0 || usedIds.has(id)) {
        while (usedIds.has(nextFallbackId)) nextFallbackId -= 1;
        id = nextFallbackId;
      }
      usedIds.add(id);
      cleanedBirds.push({ ...item, id });
    }

    return { name: baseName, birds: normalizeBirds(cleanedBirds) };
  }

  function uniqueImportedDeckName(baseName) {
    const existingNames = new Set(state.decks.map((deck) => String(deck.name).toLowerCase()));
    if (!existingNames.has(baseName.toLowerCase())) return baseName;

    for (let i = 0; i < 1000; i++) {
      const suffix = i === 0 ? ' (imported)' : ' (imported ' + (i + 1) + ')';
      const candidate = baseName.slice(0, Math.max(1, 60 - suffix.length)).trimEnd() + suffix;
      if (!existingNames.has(candidate.toLowerCase())) return candidate;
    }
    return baseName + ' ' + Date.now();
  }

  function addImportedDeck(parsed) {
    const previousActiveId = state.activeDeckId;
    const id = makeId('deck');
    const name = uniqueImportedDeckName(parsed.name);
    const newDeck = { id, name, birds: parsed.birds, results: {}, scoreVisible: false };
    state.decks.push(newDeck);
    state.activeDeckId = id;

    if (!saveState()) {
      state.decks = state.decks.filter((deck) => deck.id !== id);
      state.activeDeckId = previousActiveId;
      renderAll();
      return { ok: false, name, count: 0 };
    }

    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    quizOrderIds = [];
    renderAll();
    return { ok: true, name, count: newDeck.birds.length };
  }

  function birdCountLabel(count) {
    return count + (count === 1 ? ' bird' : ' birds');
  }

  async function onImportDeckFileChange(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    if (importDeckButton) importDeckButton.disabled = true;
    try {
      const text = await file.text();
      const parsed = parseImportedDeck(text, file.name);
      const result = addImportedDeck(parsed);
      if (!result.ok) {
        setStatus('Could not import "' + result.name + '" (device storage may be full).', 'deck', true);
        return;
      }
      setStatus('Imported "' + result.name + '" (' + birdCountLabel(result.count) + ') as a new deck.', 'deck', false);
    } catch (error) {
      console.warn('Could not import deck:', error);
      const reason = (error && error.message) || 'invalid file.';
      setStatus('Could not import "' + file.name + '": ' + reason, 'deck', true);
    } finally {
      if (importDeckButton) importDeckButton.disabled = false;
    }
  }

  function openImportDialog() {
    if (!importDialog) return;
    addedFeaturedFiles.clear();
    featuredImportingFile = null;
    featuredEntries = [];
    if (newDeckDialogInput) newDeckDialogInput.value = '';
    setImportDialogStatus('');
    if (importFromFileButton) importFromFileButton.disabled = false;

    if (typeof importDialog.showModal === 'function') {
      if (!importDialog.open) importDialog.showModal();
    } else {
      importDialog.setAttribute('open', '');
    }
    importDialog.focus();
    loadFeaturedDecks();
  }

  function closeImportDialog() {
    if (!importDialog) return;
    if (typeof importDialog.close === 'function' && importDialog.open) {
      importDialog.close();
    } else {
      importDialog.removeAttribute('open');
    }
    featuredManifestToken += 1;
    featuredImportingFile = null;
  }

  function setImportDialogStatus(message, isError) {
    if (!importDialogStatus) return;
    importDialogStatus.textContent = message || '';
    importDialogStatus.classList.toggle('error', Boolean(isError));
  }

  // Only allow relative paths inside ./decks/ (no external URLs, no parent traversal)
  function isSafeFeaturedFile(file) {
    return typeof file === 'string'
      && file.trim().length > 0
      && !file.startsWith('/')
      && !file.includes('://')
      && !file.includes('\\')
      && !file.split('/').includes('..');
  }

  function featuredDeckUrl(file) {
    return './decks/' + file.split('/').map(encodeURIComponent).join('/');
  }

  function normalizeFeaturedEntry(item) {
    if (!item || typeof item !== 'object') return null;
    const file = typeof item.file === 'string' ? item.file.trim() : '';
    if (!isSafeFeaturedFile(file)) return null;
    const name = typeof item.name === 'string' && item.name.trim()
      ? item.name.trim()
      : file.split('/').pop().replace(/\.json$/i, '');
    const description = typeof item.description === 'string' ? item.description.trim() : '';
    const countNum = Number(item.count);
    const count = Number.isFinite(countNum) && countNum > 0 ? Math.floor(countNum) : null;
    return { file, name, description, count };
  }

  async function loadFeaturedDecks() {
    if (!featuredDecksList || !featuredDecksStatus) return;
    const token = ++featuredManifestToken;
    featuredEntries = [];
    featuredDecksList.innerHTML = '';
    featuredDecksStatus.classList.remove('error');
    featuredDecksStatus.textContent = 'Loading featured decks...';

    try {
      const response = await fetch(FEATURED_DECKS_MANIFEST_URL, {
        cache: 'no-cache',
        credentials: 'same-origin'
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (token !== featuredManifestToken || (importDialog && !importDialog.open)) return;

      const rawList = Array.isArray(data) ? data : (data && Array.isArray(data.decks) ? data.decks : []);
      featuredEntries = rawList.map(normalizeFeaturedEntry).filter(Boolean);
      featuredDecksStatus.textContent = '';
      if (featuredEntries.length === 0) {
        featuredDecksStatus.textContent = 'No featured decks are listed yet. You can import a JSON file below.';
      }
      renderFeaturedDecks();
    } catch (error) {
      if (token !== featuredManifestToken) return;
      featuredDecksList.innerHTML = '';
      featuredDecksStatus.textContent = 'Could not load featured decks right now. Check your connection, or import from a file below.';
      featuredDecksStatus.classList.add('error');
    }
  }

  function renderFeaturedDecks() {
    if (!featuredDecksList) return;
    featuredDecksList.innerHTML = '';

    for (const entry of featuredEntries) {
      const li = document.createElement('li');
      li.className = 'featured-deck-item';

      const info = document.createElement('div');
      info.className = 'featured-deck-info';

      const name = document.createElement('p');
      name.className = 'featured-deck-name';
      name.textContent = entry.name;
      info.appendChild(name);

      if (entry.count !== null) {
        const meta = document.createElement('p');
        meta.className = 'featured-deck-meta';
        meta.textContent = birdCountLabel(entry.count);
        info.appendChild(meta);
      }

      if (entry.description) {
        const desc = document.createElement('p');
        desc.className = 'featured-deck-desc';
        desc.textContent = entry.description;
        info.appendChild(desc);
      }

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'control-button primary featured-deck-add';
      button.dataset.featuredFile = entry.file;
      button.setAttribute('aria-label', 'Add featured deck "' + entry.name + '"');

      li.append(info, button);
      featuredDecksList.appendChild(li);
    }

    updateFeaturedDeckButtons();
  }

  function updateFeaturedDeckButtons() {
    if (!featuredDecksList) return;
    const busy = featuredImportingFile !== null;
    for (const button of featuredDecksList.querySelectorAll('button[data-featured-file]')) {
      const file = button.dataset.featuredFile;
      const alreadyAdded = addedFeaturedFiles.has(file);
      const isImportingThis = featuredImportingFile === file;
      button.disabled = busy || alreadyAdded;
      button.textContent = isImportingThis ? 'Adding...' : (alreadyAdded ? 'Added' : 'Add');
    }
    if (importFromFileButton) importFromFileButton.disabled = busy;
  }

  function onFeaturedDecksClick(event) {
    const button = event.target.closest('button[data-featured-file]');
    if (!button || button.disabled) return;
    importFeaturedDeck(button.dataset.featuredFile);
  }

  async function importFeaturedDeck(file) {
    if (!isSafeFeaturedFile(file) || featuredImportingFile) return;
    const entry = featuredEntries.find((item) => item.file === file);
    const label = entry ? entry.name : file;

    featuredImportingFile = file;
    updateFeaturedDeckButtons();
    setImportDialogStatus('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), FEATURED_DECK_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(featuredDeckUrl(file), {
        cache: 'no-cache',
        credentials: 'same-origin',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('could not download the deck (HTTP ' + response.status + ').');
      const text = await response.text();
      const parsed = parseImportedDeck(text, file);
      const result = addImportedDeck(parsed);
      if (!result.ok) {
        setImportDialogStatus('Could not add "' + result.name + '" (device storage may be full).', true);
        return;
      }

      addedFeaturedFiles.add(file);
      const message = 'Added "' + result.name + '" (' + birdCountLabel(result.count) + ') as a new deck.';
      setImportDialogStatus(message, false);
      setStatus(message, 'deck', false);
    } catch (error) {
      console.warn('Could not import featured deck:', error);
      const reason = (error && error.name === 'AbortError')
        ? 'request timed out. Check your connection and try again.'
        : ((error && error.message) || 'invalid deck file.');
      setImportDialogStatus('Could not import "' + label + '": ' + reason, true);
    } finally {
      window.clearTimeout(timeoutId);
      featuredImportingFile = null;
      updateFeaturedDeckButtons();
    }
  }

  function renderAll() {
    clampIndex();
    renderDeckTabs();
    if (deckNameInput) deckNameInput.value = activeDeck().name;
    renderDeckList();
    renderSearchResults();
    renderQuizHeader();
    renderCard();
    deckStatus.textContent = '';
  }

  function clampIndex() {
    const birds = getQuizBirds();
    if (birds.length === 0) {
      currentIndex = 0;
      showScore = false;
    } else if (currentIndex >= birds.length || currentIndex < 0) {
      currentIndex = Math.min(Math.max(currentIndex, 0), birds.length - 1);
    }
  }

  function renderDeckTabs() {
    if (deleteDeckButton) deleteDeckButton.disabled = state.decks.length <= 1;
    deckTabs.innerHTML = '';
    for (const deck of state.decks) {
      const item = document.createElement('div');
      item.className = 'deck-tab' + (deck.id === state.activeDeckId ? ' active' : '');
      item.dataset.deckId = deck.id;

      const selectButton = document.createElement('button');
      selectButton.type = 'button';
      selectButton.className = 'deck-tab-select';
      selectButton.dataset.deckId = deck.id;
      selectButton.setAttribute('aria-pressed', String(deck.id === state.activeDeckId));
      selectButton.setAttribute('aria-label', 'Select deck "' + deck.name + '"');
      selectButton.title = 'Select this deck';

      const name = document.createElement('span');
      name.className = 'deck-tab-name';
      name.textContent = deck.name;
      selectButton.appendChild(name);

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'deck-tab-edit';
      editButton.dataset.editDeckId = deck.id;
      editButton.setAttribute('aria-label', 'Rename or delete deck "' + deck.name + '"');
      editButton.title = 'Rename or delete deck';
      editButton.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>';

      const count = document.createElement('span');
      count.className = 'deck-tab-count';
      count.textContent = String(deck.birds.length);

      item.append(count, selectButton, editButton);
      deckTabs.appendChild(item);
    }

    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.className = 'deck-tab deck-tab-add';
    addButton.setAttribute('aria-label', 'Add a deck: new, featured, or from file');
    addButton.title = 'Add a deck';
    addButton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    deckTabs.appendChild(addButton);
  }

  function renderQuizHeader() {
    backButton.setAttribute('aria-label', 'Back to deck building from ' + activeDeck().name);
  }

  function onSearchInput() {
    cancelPendingSearch();
    const query = searchInput.value.trim();
    if (applyShortQueryState(query)) return;

    pendingSearchQuery = query;
    setStatus('Searching...', 'search');
    searchTimer = window.setTimeout(() => {
      searchTimer = null;
      if (searchInput.value.trim() !== query) return;
      runSearch(query);
    }, SEARCH_DEBOUNCE_MS);
  }

  function applyShortQueryState(query) {
    pendingSearchQuery = '';
    lastFailedSearchQuery = '';
    if (!query) {
      currentResults = [];
      lastSearchQuery = '';
      renderSearchResults();
      setStatus('', 'search');
      return true;
    }
    if (query.length < 2) {
      currentResults = [];
      lastSearchQuery = '';
      renderSearchResults();
      setStatus('Type at least 2 letters to search.', 'search');
      return true;
    }
    return false;
  }

  function cancelPendingSearch() {
    window.clearTimeout(searchTimer);
    searchTimer = null;
    if (searchController) {
      searchController.abort();
      searchController = null;
    }
    pendingSearchQuery = '';
    activeSearchRequestId += 1;
  }

  function clearSearch() {
    cancelPendingSearch();
    searchInput.value = '';
    applyShortQueryState('');
    searchInput.focus({ preventScroll: true });
  }

  function runSearchNow() {
    cancelPendingSearch();
    const query = searchInput.value.trim();
    if (applyShortQueryState(query)) return;
    if (document.activeElement === searchInput) searchInput.blur();
    runSearch(query);
  }

  // Chrome on iOS restores or edits input values without firing "input", and can drop
  // in-flight requests when backgrounded; reconcile results with the box on resume.
  function syncSearchWithInput() {
    if (activeView !== 'build' || document.visibilityState === 'hidden') return;
    const query = searchInput.value.trim();

    if (searchTimer || searchController) {
      if (query !== pendingSearchQuery) onSearchInput();
      return;
    }

    if (query.length < 2) {
      if (lastSearchQuery || currentResults.length > 0 || query !== searchInput.value) {
        cancelPendingSearch();
        applyShortQueryState(query);
      }
      return;
    }

    if (query !== lastSearchQuery || query === lastFailedSearchQuery) {
      runSearch(query);
    }
  }

  async function runSearch(query) {
    cancelPendingSearch();
    const requestId = activeSearchRequestId;
    const controller = new AbortController();
    searchController = controller;
    pendingSearchQuery = query;

    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SEARCH_TIMEOUT_MS);

    setStatus('Searching iNaturalist for birds...', 'search');

    const url = new URL('https://api.inaturalist.org/v1/taxa/autocomplete');
    url.searchParams.set('q', query);
    // /taxa/autocomplete ignores iconic_taxa; taxon_id is its ancestor filter (3 = Aves)
    url.searchParams.set('taxon_id', String(AVES_TAXON_ID));
    url.searchParams.set('per_page', String(SEARCH_LIMIT));
    url.searchParams.set('is_active', 'true');

    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Search failed with status ' + response.status);
      }

      const data = await response.json();
      if (requestId !== activeSearchRequestId) return;

      const results = Array.isArray(data.results) ? data.results : [];
      currentResults = results
        .filter((taxon) => taxon && (!taxon.iconic_taxon_name || taxon.iconic_taxon_name === 'Aves'))
        .map(normalizeTaxon)
        .filter(Boolean)
        .slice(0, SEARCH_LIMIT);
      lastSearchQuery = query;
      lastFailedSearchQuery = '';

      renderSearchResults();

      if (currentResults.length === 0) {
        setStatus('No results found for "' + query + '". Try a different name.', 'search');
      } else {
        setStatus('Showing ' + currentResults.length + ' result' + (currentResults.length === 1 ? '' : 's') + '.', 'search');
      }
    } catch (error) {
      // Aborted fetches in Chrome can reject with TypeError while reading the body
      if (requestId !== activeSearchRequestId || (controller.signal.aborted && !timedOut)) return;
      console.error('Search error:', error);
      currentResults = [];
      lastSearchQuery = '';
      lastFailedSearchQuery = query;
      renderSearchResults();
      setStatus(
        timedOut
          ? 'Search timed out. Check your connection and try again.'
          : 'Could not load results. Check your connection and try again.',
        'search',
        true
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (searchController === controller) {
        searchController = null;
        pendingSearchQuery = '';
      }
    }
  }

  function normalizeTaxon(taxon) {
    if (!taxon || !taxon.id) return null;

    const commonName = taxon.preferred_common_name || taxon.english_common_name || taxon.name || 'Unknown bird';
    const scientificName = taxon.name || '';
    const photo = taxon.default_photo || null;
    const imageUrl = pickPhotoUrl(photo);
    const thumbUrl = (photo && (photo.square_url || photo.url)) || imageUrl || '';
    const attribution = cleanAttribution(photo && photo.attribution);
    const licenseCode = photo && photo.license_code ? String(photo.license_code) : '';
    const sourceUrl = 'https://www.inaturalist.org/taxa/' + encodeURIComponent(String(taxon.id));
    const photoUrl = (photo && (photo.native_page_url || photo.url)) || '';

    return {
      id: Number(taxon.id),
      commonName,
      scientificName,
      imageUrl,
      thumbUrl,
      attribution,
      licenseCode,
      sourceUrl,
      photoUrl
    };
  }

  function pickPhotoUrl(photo) {
    if (!photo) return '';
    return photo.medium_url || photo.large_url || photo.small_url || photo.url || photo.square_url || '';
  }

  function cleanAttribution(text) {
    if (!text) return 'Unknown photographer (see iNaturalist source)';
    return String(text).replace(/^Photo\s+/i, '').replace(/\s+/g, ' ').trim();
  }

  function renderSearchResults() {
    searchResults.innerHTML = '';
    const birds = activeDeck().birds;

    for (const bird of currentResults) {
      const li = document.createElement('li');
      li.className = 'result-item';

      const thumb = createThumb(bird.thumbUrl, bird.commonName, 'result-thumb');

      const textWrap = document.createElement('div');
      const name = document.createElement('p');
      name.className = 'result-name';
      name.textContent = bird.commonName;
      const scientific = document.createElement('p');
      scientific.className = 'result-scientific';
      scientific.textContent = bird.scientificName || '—';
      textWrap.append(name, scientific);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'add-button';
      button.dataset.action = 'add';
      button.dataset.taxonId = String(bird.id);

      const alreadyAdded = birds.some((item) => item.id === bird.id);
      button.textContent = alreadyAdded ? 'Added' : 'Add';
      button.disabled = alreadyAdded;
      button.title = alreadyAdded ? 'Already in this deck' : 'Add to this deck';

      li.append(thumb, textWrap, button);
      searchResults.appendChild(li);
    }
  }

  function createThumb(url, alt, className) {
    if (url) {
      const img = document.createElement('img');
      img.className = className;
      img.src = url;
      img.alt = alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      return img;
    }

    const fallback = document.createElement('div');
    fallback.className = className + ' thumb-fallback';
    fallback.setAttribute('aria-hidden', 'true');
    fallback.textContent = '🐦';
    return fallback;
  }

  function onSearchResultsClick(event) {
    const button = event.target.closest('button[data-action="add"]');
    if (!button || button.disabled) return;

    const taxonId = Number(button.dataset.taxonId);
    const bird = currentResults.find((item) => item.id === taxonId);
    if (!bird) return;

    addBirdToDeck(bird);
  }

  async function addBirdToDeck(bird) {
    const deck = activeDeck();
    const deckId = deck.id;
    if (deck.birds.some((item) => item.id === bird.id)) {
      setStatus('"' + bird.commonName + '" is already in "' + deck.name + '".', 'search');
      return;
    }

    // Store iNaturalist image metadata locally with the card
    const deckBird = {
      id: bird.id,
      commonName: bird.commonName,
      scientificName: bird.scientificName,
      imageUrl: bird.imageUrl,
      thumbUrl: bird.thumbUrl,
      photoUrl: bird.photoUrl || '',
      attribution: bird.attribution,
      licenseCode: bird.licenseCode,
      sourceUrl: bird.sourceUrl,
      measurements: null,
      measurementsLoaded: false,
      idMarks: ''
    };

    deck.birds.push(deckBird);
    if (!quizOrderIds.includes(deckBird.id)) quizOrderIds.push(deckBird.id);
    deck.scoreVisible = false;
    showScore = false;
    saveState();
    renderDeckTabs();
    renderDeckList();
    renderSearchResults(); // update "Added" states
    if (deck.birds.length === 1) {
      currentIndex = 0;
      isFlipped = false;
      renderCard();
    }

    setStatus('Added "' + bird.commonName + '" to "' + deck.name + '". Loading measurements...', 'search');

    const measurements = await fetchMeasurements(bird.scientificName, bird.commonName);
    const storedBird = findBird(deckId, bird.id);
    if (storedBird) {
      storedBird.measurements = measurements;
      storedBird.measurementsLoaded = true;
      saveState();
      const currentBird = currentQuizBird();
      if (state.activeDeckId === deckId && currentBird && currentBird.id === bird.id) {
        renderCard();
      }
    }

    if (findBird(deckId, bird.id)) {
      setStatus('Added "' + bird.commonName + '" to "' + deck.name + '".', 'search');
    }
  }

  // BirdFYI: match primarily on scientific name to avoid name collisions like "Blue Jay" butterfly
  async function fetchMeasurements(scientificName, commonName) {
    const queries = [scientificName, commonName].filter(Boolean);
    const norm = (text) => String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');

    for (const query of queries) {
      const url = new URL('https://birdfyi.com/api/v1/birds/');
      url.searchParams.set('search', query);
      url.searchParams.set('limit', '10');

      try {
        const response = await fetch(url.toString(), { headers: { 'Accept': 'application/json' } });
        if (!response.ok) throw new Error('BirdFYI search failed: ' + response.status);
        const data = await response.json();
        const results = Array.isArray(data.results) ? data.results : [];

        const match =
          results.find((item) => norm(item.scientific_name) === norm(scientificName)) ||
          (norm(scientificName) === norm(commonName) ? results.find((item) => norm(item.common_name) === norm(commonName)) : null) ||
          results.find((item) => norm(item.common_name) === norm(commonName));

        if (match) {
          return {
            lengthCm: toNumberOrNull(match.length_cm),
            wingspanCm: toNumberOrNull(match.wingspan_cm),
            weightG: toNumberOrNull(match.weight_g)
          };
        }
      } catch (error) {
        console.warn('Could not fetch BirdFYI measurements for', query, error);
      }
    }

    return null;
  }

  function toNumberOrNull(value) {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function formatMeasure(value, unit) {
    if (value === null || value === undefined) return '—';
    const rounded = Math.round(value * 10) / 10;
    return rounded + ' ' + unit;
  }

  function findBird(deckId, birdId) {
    const deck = state.decks.find((item) => item.id === deckId);
    if (!deck) return null;
    return deck.birds.find((item) => item.id === birdId) || null;
  }

  function onDeckListClick(event) {
    const removeButton = event.target.closest('button[data-action="remove"]');
    if (removeButton) {
      removeBirdFromDeck(Number(removeButton.dataset.taxonId));
      return;
    }

    const item = event.target.closest('.deck-item[data-taxon-id]');
    if (item) {
      openBirdDialog(Number(item.dataset.taxonId));
    }
  }

  function removeBirdFromDeck(id) {
    const deck = activeDeck();
    const index = deck.birds.findIndex((item) => item.id === id);
    if (index < 0) return;

    const currentBird = currentQuizBird();
    const activeBirdId = currentBird ? currentBird.id : null;
    const [removed] = deck.birds.splice(index, 1);
    quizOrderIds = quizOrderIds.filter((birdId) => birdId !== removed.id);
    if (deck.results) delete deck.results[String(removed.id)];
    deck.scoreVisible = false;
    showScore = false;
    if (deck.birds.length === 0) {
      currentIndex = 0;
    } else if (activeBirdId !== null) {
      const nextIndex = getQuizBirds().findIndex((item) => item.id === activeBirdId);
      currentIndex = nextIndex >= 0 ? nextIndex : Math.min(currentIndex, deck.birds.length - 1);
    }

    isFlipped = false;
    saveState();
    renderDeckTabs();
    renderDeckList();
    renderSearchResults();
    renderCard();
    setStatus('Removed "' + removed.commonName + '" from "' + deck.name + '".', 'search');
  }

  function toggleDeckList() {
    if (!toggleDeckListButton || !deckList) return;
    isDeckListOpen = !isDeckListOpen;
    syncDeckListVisibility();
  }

  function syncDeckListVisibility() {
    if (!toggleDeckListButton || !deckList) return;
    deckList.hidden = !isDeckListOpen;
    toggleDeckListButton.setAttribute('aria-expanded', String(isDeckListOpen));
    toggleDeckListButton.setAttribute('aria-label', isDeckListOpen ? 'Hide birds in deck' : 'Show birds in deck');
    toggleDeckListButton.title = isDeckListOpen ? 'Hide birds' : 'Show birds';
    toggleDeckListButton.innerHTML = isDeckListOpen
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="m1 1 22 22"/></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function renderDeckList() {
    syncDeckListVisibility();
    const birds = [...activeDeck().birds].sort(compareBirdNames);
    deckCount.textContent = birds.length + ' bird' + (birds.length === 1 ? '' : 's');
    goQuizButton.disabled = birds.length === 0;

    deckList.innerHTML = '';

    if (birds.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'deck-empty';
      empty.textContent = 'No birds in this deck yet.';
      deckList.appendChild(empty);
      return;
    }

    for (const bird of birds) {
      const item = document.createElement('div');
      item.className = 'deck-item';
      item.dataset.taxonId = String(bird.id);

      const thumb = createThumb(bird.thumbUrl || bird.imageUrl, bird.commonName, 'deck-thumb');

      const info = document.createElement('button');
      info.type = 'button';
      info.className = 'deck-bird-edit';
      info.setAttribute('aria-label', 'Edit ' + bird.commonName);
      info.title = 'Edit bird details and photo';

      const name = document.createElement('p');
      name.className = 'deck-name';
      name.textContent = bird.commonName;

      const scientific = document.createElement('p');
      scientific.className = 'deck-scientific';
      scientific.textContent = bird.scientificName || '—';

      info.append(name, scientific);

      const actions = document.createElement('div');
      actions.className = 'deck-item-actions';

      const remove = createIconButton({
        action: 'remove',
        taxonId: bird.id,
        label: 'Remove ' + bird.commonName + ' from deck',
        tooltip: 'Remove from deck',
        iconSvg: '<path d="M4 4l8 8M12 4l-8 8"/>'
      });

      actions.append(remove);
      item.append(thumb, info, actions);
      deckList.appendChild(item);
    }
  }

  function compareBirdNames(a, b) {
    return String(a.commonName || '').localeCompare(String(b.commonName || ''), undefined, { sensitivity: 'base' });
  }

  function createIconButton({ action, taxonId, label, tooltip, extraClass, iconSvg }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-chip' + (extraClass ? ' ' + extraClass : '');
    button.dataset.action = action;
    button.dataset.taxonId = String(taxonId);
    button.setAttribute('aria-label', label);
    button.title = tooltip;
    button.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + iconSvg + '</svg>';
    return button;
  }

  function renderCard() {
    const birds = getQuizBirds();
    const hasCards = birds.length > 0;
    const bird = hasCards ? birds[currentIndex] : null;

    if (showScore && hasCards && scorePage) {
      quizEmpty.hidden = true;
      quizStage.hidden = true;
      if (answerPills) answerPills.hidden = true;
      if (quizHint) quizHint.hidden = true;
      progress.hidden = true;
      scorePage.hidden = false;
      renderScore();
      return;
    }

    if (scorePage) scorePage.hidden = true;
    progress.hidden = false;
    quizEmpty.hidden = hasCards;
    quizStage.hidden = !hasCards;
    // Only show the Miss pill on the answer side
    if (answerPills) answerPills.hidden = !(hasCards && isFlipped);
    renderQuizHint();

    flashcard.classList.toggle('flipped', isFlipped);
    flashcard.setAttribute('aria-pressed', String(isFlipped));
    flashcard.setAttribute('aria-label', hasCards ? (isFlipped ? 'Flashcard showing answer. Tap to flip back.' : 'Flashcard showing bird photo. Tap to flip for answer.') : 'Flashcard. Add birds to start practicing.');

    progress.textContent = hasCards ? (currentIndex + 1) + '/' + birds.length : '0/0';
    if (!bird) {
      cardImage.removeAttribute('src');
      cardImage.alt = '';
      idMarks.textContent = '';
      return;
    }

    if (bird.imageUrl) {
      cardImage.onerror = () => {
        cardImage.classList.add('hidden');
        cardPlaceholder.classList.remove('hidden');
      };
      cardImage.src = bird.imageUrl;
      cardImage.alt = 'Bird photo — guess the species';
      cardImage.classList.remove('hidden');
      cardPlaceholder.classList.add('hidden');
      cardPlaceholder.innerHTML = '<span class="placeholder-bird" aria-hidden="true">🐦</span><span>No photo available</span>';
    } else {
      cardImage.removeAttribute('src');
      cardImage.alt = '';
      cardImage.classList.add('hidden');
      cardPlaceholder.classList.remove('hidden');
      cardPlaceholder.innerHTML = '<span class="placeholder-bird" aria-hidden="true">🐦</span><span>No photo available for this bird</span>';
    }

    cardCommonNameBack.textContent = bird.commonName;
    cardScientificName.textContent = bird.scientificName || 'Scientific name unavailable';

    const measurements = bird.measurements || {};
    measureLength.textContent = bird.measurementsLoaded ? formatMeasure(measurements.lengthCm, 'cm') : 'Loading...';
    measureWingspan.textContent = bird.measurementsLoaded ? formatMeasure(measurements.wingspanCm, 'cm') : 'Loading...';
    measureWeight.textContent = bird.measurementsLoaded ? formatMeasure(measurements.weightG, 'g') : 'Loading...';

    const notes = String(bird.idMarks || '').trim();
    idMarks.textContent = notes || 'No ID marks added yet.';
    idMarks.classList.toggle('empty', !notes);

    const attributionText = shortAttribution(bird.attribution, bird.licenseCode);
    cardAttribution.textContent = attributionText;
    setLinkState(cardAttribution, bird.sourceUrl || '#', Boolean(bird.sourceUrl));

  }

  function shortAttribution(attribution, licenseCode) {
    let text = String(attribution || '').trim();
    text = text.replace(/^Photo\s+/i, '').replace(/^\(c\)\s*/i, '© ');
    text = text.split(/,\s*(?:some rights reserved|all rights reserved|no rights reserved|uploaded by)/i)[0].trim();
    const license = licenseCode ? String(licenseCode).toUpperCase() : '';
    if (license && text.indexOf(license) === -1) {
      text += ' · ' + license;
    }
    return text || 'iNaturalist';
  }

  function setLinkState(link, href, enabled) {
    link.href = href;
    if (enabled) {
      link.removeAttribute('aria-disabled');
      link.tabIndex = 0;
    } else {
      link.setAttribute('aria-disabled', 'true');
      link.tabIndex = -1;
    }
  }

  function showNext() {
    const birds = getQuizBirds();
    if (birds.length < 2 || currentIndex >= birds.length - 1) return;
    markQuizHintSeen();
    currentIndex += 1;
    isFlipped = false;
    renderCard();
    maybeLoadMeasurementsForCurrentCard();
  }

  function showPrevious() {
    const birds = getQuizBirds();
    if (birds.length < 2 || currentIndex <= 0) return;
    markQuizHintSeen();
    currentIndex -= 1;
    isFlipped = false;
    renderCard();
    maybeLoadMeasurementsForCurrentCard();
  }

  function toggleFlip() {
    if (activeDeck().birds.length === 0 || showScore) return;
    markQuizHintSeen();
    isFlipped = !isFlipped;
    renderCard();
    if (isFlipped) {
      maybeLoadMeasurementsForCurrentCard();
    }
  }

  function recordResult(outcome) {
    if (showScore) return;
    const deck = activeDeck();
    const birds = getQuizBirds();
    const bird = birds[currentIndex];
    if (!bird) return;
    markQuizHintSeen();

    if (!deck.results || typeof deck.results !== 'object') deck.results = {};
    deck.results[String(bird.id)] = outcome;

    if (currentIndex >= birds.length - 1) {
      showScore = true;
      isFlipped = false;
      saveState();
      renderCard();
      return;
    }

    saveState();
    showNext();
  }

  function renderScore() {
    const deck = activeDeck();
    const results = deck.results || {};
    const quizBirds = getQuizBirds();
    const total = quizBirds.length;
    let correct = 0;
    let answered = 0;
    const missedBirds = [];

    for (const bird of quizBirds) {
      const outcome = results[String(bird.id)];
      if (outcome === 'correct') {
        correct += 1;
        answered += 1;
      } else if (outcome === 'missed') {
        answered += 1;
        missedBirds.push(bird);
      }
    }

    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
    let badge = '🦅';
    let title = 'Eagle Eye!';
    let message = 'Perfect field marks. You could lead the bird walk!';

    if (percent === 100) {
      badge = '🦅';
      title = 'Eagle Eye!';
      message = 'Perfect field marks. You could lead the bird walk!';
    } else if (percent >= 80) {
      badge = '🔭';
      title = 'Sharp Birder!';
      message = 'Almost flawless — just a few tricky birds left.';
    } else if (percent >= 50) {
      badge = '🐦';
      title = 'Growing Flocks!';
      message = 'Nice work! One more round and these will stick.';
    } else if (correct > 0) {
      badge = '🌿';
      title = 'Curious Explorer!';
      message = 'Every great birder starts somewhere. Give it another go!';
    } else {
      badge = '🐣';
      title = 'Fresh Feathers!';
      message = 'No worries — take another lap and study those ID marks.';
    }

    const skipped = total - answered;
    if (skipped > 0) {
      message += ' (' + skipped + ' skipped)';
    }

    scoreBadge.textContent = badge;
    scoreTitle.textContent = title;
    scoreDeckName.textContent = deck.name;
    scorePercent.textContent = percent + '%';
    scoreFraction.textContent = correct + ' / ' + total + ' correct';
    scoreMessage.textContent = message;

    scoreMissed.hidden = missedBirds.length === 0;
    scoreMissedList.innerHTML = '';
    for (const bird of missedBirds) {
      const chip = document.createElement('span');
      chip.className = 'score-missed-chip';
      chip.textContent = bird.commonName;
      scoreMissedList.appendChild(chip);
    }

    launchConfetti();
  }

  function launchConfetti() {
    confetti.innerHTML = '';
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const colors = ['#a9e6c9', '#f6d365', '#ff9b85', '#9ad7f5', '#d8b4f8', '#fffdf9'];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--fall-duration', (2.4 + Math.random() * 2).toFixed(2) + 's');
      piece.style.setProperty('--fall-delay', (Math.random() * 1.1).toFixed(2) + 's');
      confetti.appendChild(piece);
    }
  }

  async function maybeLoadMeasurementsForCurrentCard() {
    const deckId = activeDeck().id;
    const bird = currentQuizBird();
    if (!bird || bird.measurementsLoaded || bird._measurementsLoading) return;

    bird._measurementsLoading = true;
    const measurements = await fetchMeasurements(bird.scientificName, bird.commonName);
    const storedBird = findBird(deckId, bird.id);
    if (!storedBird) return;

    storedBird._measurementsLoading = false;
    if (storedBird.measurementsLoaded) return;
    storedBird.measurements = measurements;
    storedBird.measurementsLoaded = true;

    saveState();
    const activeBird = currentQuizBird();
    if (activeView === 'quiz' && state.activeDeckId === deckId && activeBird && activeBird.id === bird.id) {
      renderCard();
    }
  }

  // Pointer swipe handling
  function onPointerDown(event) {
    if (showScore) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target.closest('a, button, textarea, input, label')) return;

    pointerStart = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: Date.now()
    };
  }

  function onPointerCancel(event) {
    if (pointerStart && event.pointerId === pointerStart.pointerId) {
      pointerStart = null;
    }
  }

  function onPointerEnd(event) {
    if (!pointerStart || event.pointerId !== pointerStart.pointerId) return;

    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    const elapsed = Date.now() - pointerStart.time;
    pointerStart = null;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    // Natural touch paging: swipe left advances (mark correct); swipe right goes back to previous bird.
    if (absX >= SWIPE_THRESHOLD_PX && absX > absY * 1.2 && elapsed < 1000) {
      suppressClick = true;
      if (dx < 0) {
        recordResult('correct');
      } else {
        showPrevious();
      }
      window.setTimeout(() => { suppressClick = false; }, 0);
      return;
    }
  }

  function setStatus(message, area, isError) {
    const target = area === 'deck' ? deckStatus : searchStatus;
    target.textContent = message || '';
    target.classList.toggle('error', Boolean(isError));
  }

  // Bird editor (Build mode only): names, measurements, ID marks, and custom photo
  function openBirdDialog(birdId) {
    if (!photoDialog || !editBirdNameInput || !editBirdIdMarksInput || !photoUrlInput || !photoSaveButton) return;
    const deck = activeDeck();
    const bird = deck.birds.find((item) => item.id === birdId);
    if (!bird) return;

    photoTarget = { deckId: deck.id, birdId: bird.id };
    pendingPhoto = null;
    photoLoadToken += 1;

    const measurements = bird.measurements || {};
    editBirdNameInput.value = bird.commonName || '';
    editBirdScientificInput.value = bird.scientificName || '';
    editBirdLengthInput.value = measurements.lengthCm === null || measurements.lengthCm === undefined ? '' : String(measurements.lengthCm);
    editBirdWingspanInput.value = measurements.wingspanCm === null || measurements.wingspanCm === undefined ? '' : String(measurements.wingspanCm);
    editBirdWeightInput.value = measurements.weightG === null || measurements.weightG === undefined ? '' : String(measurements.weightG);
    editBirdIdMarksInput.value = bird.idMarks || '';
    photoUrlInput.value = /^https?:/i.test(bird.imageUrl || '') ? bird.imageUrl : '';
    photoUrlInput.dataset.initialUrl = photoUrlInput.value;
    photoFileInput.value = '';
    photoCreditInput.value = bird.originalPhoto ? (bird.attribution || '') : '';
    photoUrlLoad.disabled = false;
    photoFileInput.disabled = false;
    photoSaveButton.disabled = false;
    photoResetButton.hidden = !bird.originalPhoto;
    setPhotoDialogStatus(bird.originalPhoto ? 'Currently using a custom photo.' : '');
    showPhotoPreview(bird.imageUrl || '');

    if (typeof photoDialog.showModal === 'function') {
      if (!photoDialog.open) photoDialog.showModal();
    } else {
      photoDialog.setAttribute('open', '');
    }
    photoDialog.focus();
  }

  function closeBirdDialog() {
    if (typeof photoDialog.close === 'function' && photoDialog.open) {
      photoDialog.close();
    } else {
      photoDialog.removeAttribute('open');
    }
    photoLoadToken += 1;
    photoTarget = null;
    pendingPhoto = null;
  }

  function showPhotoPreview(url) {
    if (url) {
      photoPreview.onerror = () => {
        photoPreview.hidden = true;
        photoPreviewEmpty.hidden = false;
        photoPreviewEmpty.textContent = 'Preview unavailable';
      };
      photoPreview.src = url;
      photoPreview.hidden = false;
      photoPreviewEmpty.hidden = true;
    } else {
      photoPreview.removeAttribute('src');
      photoPreview.hidden = true;
      photoPreviewEmpty.hidden = false;
      photoPreviewEmpty.textContent = 'No photo selected';
    }
  }

  function setPhotoDialogStatus(message, isError) {
    photoDialogStatus.textContent = message || '';
    photoDialogStatus.classList.toggle('error', Boolean(isError));
  }

  function setPhotoDialogBusy(isBusy) {
    photoUrlLoad.disabled = isBusy;
    photoFileInput.disabled = isBusy;
  }

  async function onPhotoUrlSubmit(event) {
    event.preventDefault();
    if (!photoTarget || savingBirdEdits) return;

    const rawUrl = photoUrlInput.value.trim();
    let parsed = null;
    try {
      parsed = new URL(rawUrl);
    } catch (error) {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      setPhotoDialogStatus('Enter a valid image URL starting with http:// or https://.', true);
      photoUrlInput.focus();
      return;
    }

    const url = parsed.href;
    const token = ++photoLoadToken;
    pendingPhoto = null;
    setPhotoDialogBusy(true);
    setPhotoDialogStatus('Loading preview...');

    try {
      await verifyImageLoads(url);
      if (token !== photoLoadToken || !photoTarget) return;
      pendingPhoto = { url, kind: 'url' };
      showPhotoPreview(url);
      setPhotoDialogStatus('Preview loaded. Tap Save changes to apply.');
    } catch (error) {
      if (token !== photoLoadToken || !photoTarget) return;
      setPhotoDialogStatus((error && error.message) || 'Could not load that image URL.', true);
    } finally {
      if (token === photoLoadToken && photoTarget) {
        setPhotoDialogBusy(false);
      }
    }
  }

  async function onPhotoFileChange(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file || !photoTarget) return;

    if (file.type && !file.type.startsWith('image/')) {
      setPhotoDialogStatus('Please choose an image file.', true);
      return;
    }

    const token = ++photoLoadToken;
    pendingPhoto = null;
    setPhotoDialogBusy(true);
    setPhotoDialogStatus('Preparing image...');

    try {
      const dataUrl = await fileToDataUrl(file);
      if (token !== photoLoadToken || !photoTarget) return;
      pendingPhoto = { url: dataUrl, kind: 'file' };
      showPhotoPreview(dataUrl);
      setPhotoDialogStatus('Photo ready. Tap Save changes to apply.');
    } catch (error) {
      if (token !== photoLoadToken || !photoTarget) return;
      console.warn('Could not process selected image:', error);
      setPhotoDialogStatus('Could not read that image. Try a different photo or format.', true);
    } finally {
      if (token === photoLoadToken && photoTarget) {
        setPhotoDialogBusy(false);
      }
    }
  }

  function verifyImageLoads(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const cleanup = () => {
        window.clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
      };
      const timer = window.setTimeout(() => {
        cleanup();
        img.src = '';
        reject(new Error('That image took too long to load. Check the URL and try again.'));
      }, PHOTO_URL_TIMEOUT_MS);

      img.onload = () => {
        cleanup();
        if (img.naturalWidth === 0) {
          reject(new Error('That URL did not return a usable image.'));
          return;
        }
        resolve(url);
      };
      img.onerror = () => {
        cleanup();
        reject(new Error('Could not load that image. Make sure the link points directly to an image (e.g. .jpg, .png).'));
      };
      img.src = url;
    });
  }

  async function fileToDataUrl(file) {
    const objectUrl = URL.createObjectURL(file);
    let img;
    try {
      img = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('Could not decode image file.'));
        element.src = objectUrl;
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    const attempts = [
      { maxDim: 1200, quality: 0.82 },
      { maxDim: 900, quality: 0.74 },
      { maxDim: 700, quality: 0.68 }
    ];
    let dataUrl = '';
    for (const attempt of attempts) {
      dataUrl = drawImageToDataUrl(img, attempt.maxDim, attempt.quality);
      if (dataUrl.length <= CUSTOM_PHOTO_MAX_CHARS) break;
    }
    return dataUrl;
  }

  function drawImageToDataUrl(img, maxDim, quality) {
    const naturalWidth = img.naturalWidth || 1;
    const naturalHeight = img.naturalHeight || 1;
    const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function currentPhotoSnapshot(bird) {
    return {
      imageUrl: bird.imageUrl || '',
      thumbUrl: bird.thumbUrl || '',
      photoUrl: bird.photoUrl || '',
      attribution: bird.attribution || '',
      licenseCode: bird.licenseCode || '',
      sourceUrl: bird.sourceUrl || ''
    };
  }

  function restorePhotoSnapshot(bird, snapshot) {
    bird.imageUrl = snapshot.imageUrl;
    bird.thumbUrl = snapshot.thumbUrl;
    bird.photoUrl = snapshot.photoUrl;
    bird.attribution = snapshot.attribution;
    bird.licenseCode = snapshot.licenseCode;
    bird.sourceUrl = snapshot.sourceUrl;
  }

  function stageOriginalPhoto() {
    if (!photoTarget) return;
    const bird = findBird(photoTarget.deckId, photoTarget.birdId);
    if (!bird || !bird.originalPhoto) return;

    pendingPhoto = { kind: 'original' };
    showPhotoPreview(bird.originalPhoto.imageUrl || '');
    photoCreditInput.value = bird.originalPhoto.attribution || '';
    setPhotoDialogStatus('Original photo selected. Tap Save changes to apply.');
  }

  async function saveBirdEdits() {
    if (!photoTarget || savingBirdEdits) return;
    const { deckId, birdId } = photoTarget;
    const bird = findBird(deckId, birdId);
    if (!bird) {
      closeBirdDialog();
      return;
    }

    const name = editBirdNameInput.value.trim();
    if (!name) {
      setPhotoDialogStatus('Please enter a bird name.', true);
      editBirdNameInput.focus();
      return;
    }

    const measureFields = [
      { input: editBirdLengthInput, key: 'lengthCm', label: 'Length' },
      { input: editBirdWingspanInput, key: 'wingspanCm', label: 'Wingspan' },
      { input: editBirdWeightInput, key: 'weightG', label: 'Weight' }
    ];
    const measurements = {};
    for (const field of measureFields) {
      const raw = field.input.value.trim();
      if (raw === '') {
        measurements[field.key] = null;
        continue;
      }
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0) {
        setPhotoDialogStatus(field.label + ' must be a non-negative number, or left blank.', true);
        field.input.focus();
        return;
      }
      measurements[field.key] = value;
    }

    // Allow saving a URL typed directly into the field even if Preview wasn't tapped
    let photoChange = pendingPhoto;
    const rawUrl = photoUrlInput.value.trim();
    if (!photoChange && rawUrl && rawUrl !== (photoUrlInput.dataset.initialUrl || '')) {
      let parsed = null;
      try {
        parsed = new URL(rawUrl);
      } catch (error) {
        parsed = null;
      }
      if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
        setPhotoDialogStatus('Enter a valid image URL starting with http:// or https://, or Preview an uploaded photo instead.', true);
        photoUrlInput.focus();
        return;
      }

      savingBirdEdits = true;
      setPhotoDialogBusy(true);
      photoSaveButton.disabled = true;
      setPhotoDialogStatus('Loading image...');
      try {
        await verifyImageLoads(parsed.href);
      } catch (error) {
        if (photoTarget) {
          setPhotoDialogStatus((error && error.message) || 'Could not load that image URL.', true);
        }
        return;
      } finally {
        savingBirdEdits = false;
        setPhotoDialogBusy(false);
        photoSaveButton.disabled = false;
      }

      // Dialog might have been closed or switched while the image loaded
      if (!photoTarget || photoTarget.birdId !== birdId || !photoDialog.open) return;
      photoChange = { url: parsed.href, kind: 'url' };
    }

    const previous = {
      commonName: bird.commonName,
      scientificName: bird.scientificName,
      idMarks: bird.idMarks,
      measurements: bird.measurements ? { ...bird.measurements } : null,
      measurementsLoaded: bird.measurementsLoaded,
      photo: currentPhotoSnapshot(bird),
      originalPhoto: bird.originalPhoto ? { ...bird.originalPhoto } : null
    };

    bird.commonName = name;
    bird.scientificName = editBirdScientificInput.value.trim();
    bird.measurements = measurements;
    bird.measurementsLoaded = true;
    bird.idMarks = editBirdIdMarksInput.value.trim();

    if (photoChange && photoChange.kind === 'original') {
      if (bird.originalPhoto) {
        restorePhotoSnapshot(bird, bird.originalPhoto);
        delete bird.originalPhoto;
      }
    } else if (photoChange) {
      const credit = photoCreditInput.value.trim();
      const isWebUrl = photoChange.kind === 'url';

      if (!bird.originalPhoto) {
        bird.originalPhoto = { ...previous.photo };
      }

      bird.imageUrl = photoChange.url;
      // Uploaded data URLs are large, so reuse imageUrl for thumbnails instead of storing a second copy
      bird.thumbUrl = isWebUrl ? photoChange.url : '';
      bird.photoUrl = isWebUrl ? photoChange.url : '';
      bird.attribution = credit || (isWebUrl ? 'Web photo' : 'My photo');
      bird.licenseCode = '';
      bird.sourceUrl = isWebUrl ? photoChange.url : '';
    } else {
      const credit = photoCreditInput.value.trim();
      if (credit && credit !== (bird.attribution || '')) {
        bird.attribution = credit;
      }
    }

    if (!saveState()) {
      bird.commonName = previous.commonName;
      bird.scientificName = previous.scientificName;
      bird.idMarks = previous.idMarks;
      bird.measurements = previous.measurements;
      bird.measurementsLoaded = previous.measurementsLoaded;
      restorePhotoSnapshot(bird, previous.photo);
      if (previous.originalPhoto) bird.originalPhoto = previous.originalPhoto;
      else delete bird.originalPhoto;
      setPhotoDialogStatus('Could not save changes on this device (storage may be full). Try a web URL or smaller image.', true);
      return;
    }

    closeBirdDialog();
    refreshAfterBirdChange('Saved changes for "' + name + '".');
  }

  function refreshAfterBirdChange(message) {
    renderDeckList();
    renderCard();
    if (activeView === 'build') {
      setStatus(message, 'deck');
    }
  }

  // Storage
  function loadState() {
    try {
      const raw = localStorage.getItem(DECKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.decks) && parsed.decks.length > 0) {
          const decks = parsed.decks
            .filter((deck) => deck && typeof deck === 'object')
            .map((deck) => {
              const birds = normalizeBirds(deck.birds);
              const validIds = new Set(birds.map((bird) => String(bird.id)));
              return {
                id: deck.id ? String(deck.id) : makeId('deck'),
                name: String(deck.name || 'Untitled deck'),
                birds,
                results: normalizeResults(deck.results, validIds),
                scoreVisible: false
              };
            });
          const activeDeckId = decks.some((deck) => deck.id === parsed.activeDeckId) ? parsed.activeDeckId : decks[0].id;
          return { decks, activeDeckId };
        }
      }

      // Migrate from the original single-deck format
      const legacyRaw = localStorage.getItem(LEGACY_DECK_KEY);
      const legacyBirds = legacyRaw ? JSON.parse(legacyRaw) : [];
      const firstDeck = {
        id: makeId('deck'),
        name: 'My Birds',
        birds: normalizeBirds(Array.isArray(legacyBirds) ? legacyBirds : []),
        results: {},
        scoreVisible: false
      };
      const migrated = { decks: [firstDeck], activeDeckId: firstDeck.id };
      localStorage.setItem(DECKS_KEY, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_DECK_KEY);
      return migrated;
    } catch (error) {
      console.warn('Could not load decks:', error);
      const fallback = { id: makeId('deck'), name: 'My Birds', birds: [], results: {}, scoreVisible: false };
      return { decks: [fallback], activeDeckId: fallback.id };
    }
  }

  function normalizeResults(raw, validIds) {
    const results = {};
    if (!raw || typeof raw !== 'object') return results;
    for (const [key, value] of Object.entries(raw)) {
      if ((value === 'correct' || value === 'missed') && (!validIds || validIds.has(String(key)))) {
        results[String(key)] = value;
      }
    }
    return results;
  }

  function normalizeBirds(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item === 'object' && item.id)
      .map((item) => ({
        id: Number(item.id),
        commonName: String(item.commonName || item.name || 'Unknown bird'),
        scientificName: String(item.scientificName || ''),
        imageUrl: String(item.imageUrl || ''),
        thumbUrl: String(item.thumbUrl || ''),
        photoUrl: String(item.photoUrl || ''),
        attribution: String(item.attribution || ''),
        licenseCode: String(item.licenseCode || ''),
        sourceUrl: String(item.sourceUrl || (Number(item.id) > 0 ? 'https://www.inaturalist.org/taxa/' + item.id : '')),
        originalPhoto: item.originalPhoto && typeof item.originalPhoto === 'object' ? {
          imageUrl: String(item.originalPhoto.imageUrl || ''),
          thumbUrl: String(item.originalPhoto.thumbUrl || item.originalPhoto.imageUrl || ''),
          photoUrl: String(item.originalPhoto.photoUrl || ''),
          attribution: String(item.originalPhoto.attribution || ''),
          licenseCode: String(item.originalPhoto.licenseCode || ''),
          sourceUrl: String(item.originalPhoto.sourceUrl || '')
        } : undefined,
        measurements: item.measurements && typeof item.measurements === 'object' ? {
          lengthCm: toNumberOrNull(item.measurements.lengthCm),
          wingspanCm: toNumberOrNull(item.measurements.wingspanCm),
          weightG: toNumberOrNull(item.measurements.weightG)
        } : null,
        measurementsLoaded: Boolean(item.measurementsLoaded || item.measurements),
        idMarks: String(item.idMarks || '')
      }));
  }

  function saveState() {
    try {
      // Avoid persisting transient runtime flags
      const toSave = {
        activeDeckId: state.activeDeckId,
        decks: state.decks.map((deck) => ({
          ...deck,
          scoreVisible: false,
          birds: deck.birds.map(({ _measurementsLoading, ...rest }) => rest)
        }))
      };
      localStorage.setItem(DECKS_KEY, JSON.stringify(toSave));
      return true;
    } catch (error) {
      console.warn('Could not save decks:', error);
      setStatus('Could not save your decks on this device (storage may be full).', 'deck', true);
      return false;
    }
  }
})();
