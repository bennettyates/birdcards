(() => {
  'use strict';

  const DECKS_KEY = 'birdcards.decks.v1';
  const LEGACY_DECK_KEY = 'birdcards.deck.v1';
  const SEARCH_LIMIT = 8;
  const SEARCH_DEBOUNCE_MS = 350;
  const SWIPE_THRESHOLD_PX = 45;
  const SCORE_SWIPE_THRESHOLD_PX = 60;
  const PHOTO_URL_TIMEOUT_MS = 15000;
  const CUSTOM_PHOTO_MAX_CHARS = 900000;

  // View elements
  const tabBuild = document.getElementById('tab-build');
  const tabQuiz = document.getElementById('tab-quiz');
  const viewBuild = document.getElementById('view-build');
  const viewQuiz = document.getElementById('view-quiz');

  // Deck management elements
  const deckTabs = document.getElementById('deck-tabs');
  const deckNameInput = document.getElementById('deck-name-input');
  const newDeckButton = document.getElementById('new-deck-button');
  const renameDeckButton = document.getElementById('rename-deck-button');
  const deleteDeckButton = document.getElementById('delete-deck-button');
  const deckStatus = document.getElementById('deck-status');
  const deckCount = document.getElementById('deck-count');
  const deckList = document.getElementById('deck-list');
  const goQuizButton = document.getElementById('go-quiz-button');
  const backButton = document.getElementById('back-button');
  const emptyBuildButton = document.getElementById('empty-build-button');
  const quizEmpty = document.getElementById('quiz-empty');
  const quizStage = document.getElementById('quiz-stage');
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
  const changePhotoButton = document.getElementById('change-photo-button');

  // Custom photo dialog elements
  const photoDialog = document.getElementById('photo-dialog');
  const photoDialogClose = document.getElementById('photo-dialog-close');
  const photoDialogBird = document.getElementById('photo-dialog-bird');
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

  // Swipe tracking
  let pointerStart = null;
  let suppressClick = false;

  // Custom photo dialog state
  let photoTarget = null;
  let pendingPhoto = null;
  let photoLoadToken = 0;

  init();

  function init() {
    clampIndex();
    showScore = Boolean(activeDeck().scoreVisible);
    bindEvents();
    renderAll();

    const initialQuery = searchInput.value.trim();
    if (initialQuery) {
      runSearch(initialQuery);
    } else {
      setStatus('Search for a bird to build your deck.', 'search');
    }
  }

  function activeDeck() {
    return state.decks.find((deck) => deck.id === state.activeDeckId) || state.decks[0];
  }

  function bindEvents() {
    tabBuild.addEventListener('click', () => setView('build'));
    tabQuiz.addEventListener('click', () => setView('quiz'));
    backButton.addEventListener('click', () => setView('build'));
    goQuizButton.addEventListener('click', startQuizRun);
    emptyBuildButton.addEventListener('click', () => setView('build'));
    retryButton.addEventListener('click', startQuizRun);
    scoreBackButton.addEventListener('click', () => setView('build'));

    markMissedButton.addEventListener('click', () => recordResult('missed'));
    scoreMissedList.addEventListener('click', (event) => {
      const chip = event.target.closest('button[data-bird-id]');
      if (!chip) return;
      const index = activeDeck().birds.findIndex((bird) => bird.id === Number(chip.dataset.birdId));
      if (index < 0) return;
      currentIndex = index;
      isFlipped = false;
      showScore = false;
      activeDeck().scoreVisible = false;
      saveState();
      renderCard();
      maybeLoadMeasurementsForCurrentCard();
    });

    deckTabs.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-deck-id]');
      if (!button) return;
      selectDeck(button.dataset.deckId);
    });

    newDeckButton.addEventListener('click', createDeckFromInput);
    deckNameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        createDeckFromInput();
      }
    });

    renameDeckButton.addEventListener('click', () => {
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
    });

    deleteDeckButton.addEventListener('click', () => {
      if (state.decks.length <= 1) return;
      const deck = activeDeck();
      const ok = window.confirm('Delete deck "' + deck.name + '" and its ' + deck.birds.length + ' bird' + (deck.birds.length === 1 ? '' : 's') + ' from this device?');
      if (!ok) return;

      const index = state.decks.findIndex((item) => item.id === deck.id);
      state.decks.splice(index, 1);
      state.activeDeckId = state.decks[Math.min(index, state.decks.length - 1)].id;
      currentIndex = 0;
      isFlipped = false;
      showScore = Boolean(activeDeck().scoreVisible);
      saveState();
      renderAll();
      deckStatus.textContent = 'Deleted deck "' + deck.name + '".';
    });

    searchInput.addEventListener('input', onSearchInput);
    clearSearchButton.addEventListener('click', () => {
      searchInput.value = '';
      currentResults = [];
      renderSearchResults();
      setStatus('Search for a bird to build your deck.', 'search');
      searchInput.focus();
    });

    searchResults.addEventListener('click', onSearchResultsClick);
    deckList.addEventListener('click', onDeckListClick);

    idMarks.addEventListener('input', () => {
      const bird = activeDeck().birds[currentIndex];
      if (!bird) return;
      bird.idMarks = idMarks.value;
      saveState();
    });

    flashcard.addEventListener('click', (event) => {
      if (suppressClick) {
        suppressClick = false;
        event.preventDefault();
        return;
      }
      // Let interactive controls on the card back work without flipping
      if (event.target.closest('a, button, textarea, label, input')) return;
      toggleFlip();
    });

    flashcard.addEventListener('keydown', (event) => {
      if (event.target !== flashcard) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleFlip();
      }
    });

    // Pointer-based swipe (works for touch and mouse drag)
    flashcard.addEventListener('pointerdown', onPointerDown);
    flashcard.addEventListener('pointerup', onPointerEnd);
    flashcard.addEventListener('pointercancel', onPointerCancel);
    flashcard.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && pointerStart && event.pointerId === pointerStart.pointerId) {
        onPointerEnd(event);
      }
    });

    // Custom photo dialog
    changePhotoButton.addEventListener('click', () => {
      if (showScore) return;
      const bird = activeDeck().birds[currentIndex];
      if (bird) openPhotoDialog(bird.id);
    });
    photoDialogClose.addEventListener('click', closePhotoDialog);
    photoCancelButton.addEventListener('click', closePhotoDialog);
    photoDialog.addEventListener('click', (event) => {
      if (event.target === photoDialog) closePhotoDialog();
    });
    photoDialog.addEventListener('close', () => {
      // Ignore a queued close event if the dialog has already been reopened
      if (photoDialog.open) return;
      photoLoadToken += 1;
      photoTarget = null;
      pendingPhoto = null;
    });
    photoUrlForm.addEventListener('submit', onPhotoUrlSubmit);
    photoFileInput.addEventListener('change', onPhotoFileChange);
    photoSaveButton.addEventListener('click', applyPendingPhoto);
    photoResetButton.addEventListener('click', resetBirdPhoto);

    // Keyboard navigation for convenience on desktop
    document.addEventListener('keydown', (event) => {
      if (photoDialog.open) return;
      if (activeView !== 'quiz' || showScore || shouldIgnoreGlobalKey(event)) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrevious();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showNext();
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
    tabBuild.classList.toggle('active', isBuild);
    tabQuiz.classList.toggle('active', !isBuild);
    if (isBuild) {
      tabBuild.setAttribute('aria-current', 'page');
      tabQuiz.removeAttribute('aria-current');
    } else {
      tabQuiz.setAttribute('aria-current', 'page');
      tabBuild.removeAttribute('aria-current');
      showScore = Boolean(activeDeck().scoreVisible) && activeDeck().birds.length > 0;
      renderCard();
      if (!showScore) maybeLoadMeasurementsForCurrentCard();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startQuizRun() {
    const deck = activeDeck();
    deck.results = {};
    deck.scoreVisible = false;
    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    saveState();
    renderDeckList();
    setView('quiz');
  }

  function selectDeck(deckId) {
    if (!state.decks.some((deck) => deck.id === deckId) || state.activeDeckId === deckId) return;
    state.activeDeckId = deckId;
    currentIndex = 0;
    isFlipped = false;
    showScore = Boolean(activeDeck().scoreVisible);
    saveState();
    renderAll();
    deckStatus.textContent = 'Selected "' + activeDeck().name + '".';
  }

  function createDeckFromInput() {
    const name = deckNameInput.value.trim();
    if (!name) {
      deckStatus.textContent = 'Type a name for your new deck.';
      deckNameInput.focus();
      return;
    }

    const id = makeId('deck');
    state.decks.push({ id, name, birds: [] });
    state.activeDeckId = id;
    currentIndex = 0;
    isFlipped = false;
    showScore = false;
    deckNameInput.value = '';
    saveState();
    renderAll();
    deckStatus.textContent = 'Created deck "' + name + '".';
  }

  function makeId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function renderAll() {
    clampIndex();
    renderDeckTabs();
    deckNameInput.value = activeDeck().name;
    renderDeckList();
    renderSearchResults();
    renderQuizHeader();
    renderCard();
    deckStatus.textContent = '';
  }

  function clampIndex() {
    const count = activeDeck().birds.length;
    if (count === 0) {
      currentIndex = 0;
      showScore = false;
    } else if (currentIndex >= count || currentIndex < 0) {
      currentIndex = Math.min(Math.max(currentIndex, 0), count - 1);
    }
  }

  function renderDeckTabs() {
    deleteDeckButton.disabled = state.decks.length <= 1;
    deckTabs.innerHTML = '';
    for (const deck of state.decks) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'deck-tab' + (deck.id === state.activeDeckId ? ' active' : '');
      button.dataset.deckId = deck.id;
      button.setAttribute('aria-pressed', String(deck.id === state.activeDeckId));

      const name = document.createElement('span');
      name.className = 'deck-tab-name';
      name.textContent = deck.name;

      const count = document.createElement('span');
      count.className = 'deck-tab-count';
      count.textContent = String(deck.birds.length);

      button.append(name, count);
      deckTabs.appendChild(button);
    }
  }

  function renderQuizHeader() {
    backButton.setAttribute('aria-label', 'Back to deck building from ' + activeDeck().name);
  }

  function onSearchInput() {
    const query = searchInput.value.trim();
    window.clearTimeout(searchTimer);

    if (!query) {
      if (searchController) searchController.abort();
      currentResults = [];
      renderSearchResults();
      setStatus('Search for a bird to build your deck.', 'search');
      return;
    }

    if (query.length < 2) {
      setStatus('Type at least 2 letters to search.', 'search');
      currentResults = [];
      renderSearchResults();
      return;
    }

    setStatus('Searching...', 'search');
    searchTimer = window.setTimeout(() => {
      runSearch(query);
    }, SEARCH_DEBOUNCE_MS);
  }

  async function runSearch(query) {
    const requestId = ++activeSearchRequestId;
    if (searchController) searchController.abort();
    searchController = new AbortController();

    setStatus('Searching iNaturalist for birds...', 'search');

    const url = new URL('https://api.inaturalist.org/v1/taxa/autocomplete');
    url.searchParams.set('q', query);
    url.searchParams.set('iconic_taxa', 'Aves');
    url.searchParams.set('per_page', String(SEARCH_LIMIT));
    url.searchParams.set('is_active', 'true');

    try {
      const response = await fetch(url.toString(), {
        signal: searchController.signal,
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Search failed with status ' + response.status);
      }

      const data = await response.json();
      if (requestId !== activeSearchRequestId) return;

      const results = Array.isArray(data.results) ? data.results : [];
      currentResults = results.map(normalizeTaxon).filter(Boolean);

      renderSearchResults();

      if (currentResults.length === 0) {
        setStatus('No results found for "' + query + '". Try a different name.', 'search');
      } else {
        setStatus('Showing ' + currentResults.length + ' result' + (currentResults.length === 1 ? '' : 's') + '.', 'search');
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      console.error('Search error:', error);
      if (requestId !== activeSearchRequestId) return;
      currentResults = [];
      renderSearchResults();
      setStatus('Could not load results. Check your connection and try again.', 'search', true);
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
      if (state.activeDeckId === deckId && deck.birds[currentIndex] && deck.birds[currentIndex].id === bird.id) {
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
    const photoButton = event.target.closest('button[data-action="photo"]');
    if (photoButton) {
      openPhotoDialog(Number(photoButton.dataset.taxonId));
      return;
    }

    const removeButton = event.target.closest('button[data-action="remove"]');
    if (removeButton) {
      const id = Number(removeButton.dataset.taxonId);
      removeBirdFromDeck(id);
      return;
    }

    const moveButton = event.target.closest('button[data-action="move"]');
    if (moveButton) {
      const id = Number(moveButton.dataset.taxonId);
      moveBirdInDeck(id, moveButton.dataset.direction === 'up' ? -1 : 1);
      return;
    }

    const selectButton = event.target.closest('button[data-action="select"]');
    if (selectButton) {
      const id = Number(selectButton.dataset.taxonId);
      const index = activeDeck().birds.findIndex((item) => item.id === id);
      if (index >= 0) {
        currentIndex = index;
        isFlipped = false;
        showScore = false;
        activeDeck().scoreVisible = false;
        saveState();
        renderCard();
        setView('quiz');
      }
    }
  }

  function moveBirdInDeck(id, direction) {
    const deck = activeDeck();
    const index = deck.birds.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= deck.birds.length) return;

    const activeBirdId = deck.birds[currentIndex] ? deck.birds[currentIndex].id : null;
    const [bird] = deck.birds.splice(index, 1);
    deck.birds.splice(target, 0, bird);
    if (activeBirdId !== null) {
      currentIndex = deck.birds.findIndex((item) => item.id === activeBirdId);
    }

    saveState();
    renderDeckList();
    renderCard();
    setStatus('Moved "' + bird.commonName + '" ' + (direction < 0 ? 'up' : 'down') + ' in "' + deck.name + '".', 'deck');
  }

  function removeBirdFromDeck(id) {
    const deck = activeDeck();
    const index = deck.birds.findIndex((item) => item.id === id);
    if (index < 0) return;

    const [removed] = deck.birds.splice(index, 1);
    if (deck.results) delete deck.results[String(removed.id)];
    deck.scoreVisible = false;
    showScore = false;
    if (deck.birds.length === 0) {
      currentIndex = 0;
    } else if (index < currentIndex) {
      currentIndex -= 1;
    } else if (index === currentIndex) {
      currentIndex = Math.min(currentIndex, deck.birds.length - 1);
    }

    isFlipped = false;
    saveState();
    renderDeckTabs();
    renderDeckList();
    renderSearchResults();
    renderCard();
    setStatus('Removed "' + removed.commonName + '" from "' + deck.name + '".', 'search');
  }

  function renderDeckList() {
    const birds = activeDeck().birds;
    deckCount.textContent = birds.length + ' bird' + (birds.length === 1 ? '' : 's');
    goQuizButton.disabled = birds.length === 0;

    deckList.innerHTML = '';

    if (birds.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'deck-empty';
      empty.textContent = 'No birds in this deck yet. Search above and add a few.';
      deckList.appendChild(empty);
      return;
    }

    for (let i = 0; i < birds.length; i++) {
      const bird = birds[i];
      const item = document.createElement('div');
      item.className = 'deck-item';

      const thumb = createThumb(bird.thumbUrl || bird.imageUrl, bird.commonName, 'deck-thumb');

      const info = document.createElement('button');
      info.type = 'button';
      info.dataset.action = 'select';
      info.dataset.taxonId = String(bird.id);
      info.className = 'deck-select';
      info.style.all = 'unset';
      info.style.cursor = 'pointer';
      info.style.display = 'block';
      info.style.minWidth = '0';

      const name = document.createElement('p');
      name.className = 'deck-name';
      name.textContent = (i === currentIndex ? '• ' : '') + bird.commonName;

      const scientific = document.createElement('p');
      scientific.className = 'deck-scientific';
      scientific.textContent = bird.scientificName || '—';

      info.append(name, scientific);
      info.setAttribute('aria-label', 'Quiz ' + bird.commonName);

      const reorder = document.createElement('div');
      reorder.className = 'reorder-controls';
      reorder.append(
        createMoveButton(bird, 'up', i === 0),
        createMoveButton(bird, 'down', i === birds.length - 1)
      );

      const actions = document.createElement('div');
      actions.className = 'deck-item-actions';

      const photo = createIconButton({
        action: 'photo',
        taxonId: bird.id,
        label: 'Change photo for ' + bird.commonName,
        tooltip: 'Change photo',
        iconSvg: '<path d="M2 5.5A1.5 1.5 0 0 1 3.5 4H5l1-1.5h4L11 4h1.5A1.5 1.5 0 0 1 14 5.5v7A1.5 1.5 0 0 1 12.5 14h-9A1.5 1.5 0 0 1 2 12.5z"/><circle cx="8" cy="9" r="2.5"/>'
      });

      const remove = createIconButton({
        action: 'remove',
        taxonId: bird.id,
        label: 'Remove ' + bird.commonName + ' from deck',
        tooltip: 'Remove from deck',
        extraClass: 'remove-icon',
        iconSvg: '<path d="M4 4l8 8M12 4l-8 8"/>'
      });

      actions.append(photo, remove);
      item.append(thumb, info, reorder, actions);
      deckList.appendChild(item);
    }
  }

  function createMoveButton(bird, direction, disabled) {
    const path = direction === 'up' ? '<path d="M3.5 10 8 5.5 12.5 10"/>' : '<path d="M3.5 6 8 10.5 12.5 6"/>';
    return createIconButton({
      action: 'move',
      direction,
      taxonId: bird.id,
      label: 'Move ' + bird.commonName + ' ' + direction,
      tooltip: direction === 'up' ? 'Move up' : 'Move down',
      disabled,
      iconSvg: path
    });
  }

  function createIconButton({ action, direction, taxonId, label, tooltip, extraClass, disabled, iconSvg }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'move-chip' + (extraClass ? ' ' + extraClass : '');
    button.dataset.action = action;
    if (direction) button.dataset.direction = direction;
    button.dataset.taxonId = String(taxonId);
    button.disabled = Boolean(disabled);
    button.setAttribute('aria-label', label);
    button.title = tooltip;
    button.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + iconSvg + '</svg>';
    return button;
  }

  function renderCard() {
    const birds = activeDeck().birds;
    const hasCards = birds.length > 0;
    const bird = hasCards ? birds[currentIndex] : null;

    if (showScore && hasCards) {
      quizEmpty.hidden = true;
      quizStage.hidden = true;
      answerPills.hidden = true;
      progress.hidden = true;
      scorePage.hidden = false;
      renderScore();
      return;
    }

    scorePage.hidden = true;
    progress.hidden = false;
    quizEmpty.hidden = hasCards;
    quizStage.hidden = !hasCards;
    // Only show the Miss pill on the answer side
    answerPills.hidden = !(hasCards && isFlipped);

    flashcard.classList.toggle('flipped', isFlipped);
    flashcard.setAttribute('aria-pressed', String(isFlipped));
    flashcard.setAttribute('aria-label', hasCards ? (isFlipped ? 'Flashcard showing answer. Tap to flip back.' : 'Flashcard showing bird photo. Tap to flip for answer.') : 'Flashcard. Add birds to start practicing.');

    progress.textContent = hasCards ? (currentIndex + 1) + '/' + birds.length : '0/0';
    if (!bird) {
      cardImage.removeAttribute('src');
      cardImage.alt = '';
      idMarks.disabled = true;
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

    idMarks.disabled = false;
    if (idMarks.value !== (bird.idMarks || '')) {
      idMarks.value = bird.idMarks || '';
    }

    const attributionText = shortAttribution(bird.attribution, bird.licenseCode);
    cardAttribution.textContent = attributionText;
    setLinkState(cardAttribution, bird.sourceUrl || '#', Boolean(bird.sourceUrl));

    // Keep deck list highlight in sync
    refreshDeckSelectionMarker();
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

  function refreshDeckSelectionMarker() {
    const buttons = deckList.querySelectorAll('[data-action="select"]');
    buttons.forEach((btn) => {
      const id = Number(btn.dataset.taxonId);
      const nameEl = btn.querySelector('.deck-name');
      const bird = activeDeck().birds.find((b) => b.id === id);
      if (!nameEl || !bird) return;
      const isCurrent = activeDeck().birds[currentIndex] && activeDeck().birds[currentIndex].id === id;
      nameEl.textContent = (isCurrent ? '• ' : '') + bird.commonName;
    });
  }

  function showNext() {
    const birds = activeDeck().birds;
    if (birds.length < 2) return;
    currentIndex = (currentIndex + 1) % birds.length;
    isFlipped = false;
    renderCard();
    refreshDeckSelectionMarker();
    maybeLoadMeasurementsForCurrentCard();
  }

  function showPrevious() {
    const birds = activeDeck().birds;
    if (birds.length < 2) return;
    currentIndex = (currentIndex - 1 + birds.length) % birds.length;
    isFlipped = false;
    renderCard();
    refreshDeckSelectionMarker();
    maybeLoadMeasurementsForCurrentCard();
  }

  function toggleFlip() {
    if (activeDeck().birds.length === 0 || showScore) return;
    isFlipped = !isFlipped;
    renderCard();
    if (isFlipped) {
      maybeLoadMeasurementsForCurrentCard();
    }
  }

  function recordResult(outcome) {
    if (showScore) return;
    const deck = activeDeck();
    const bird = deck.birds[currentIndex];
    if (!bird) return;

    if (!deck.results || typeof deck.results !== 'object') deck.results = {};
    deck.results[String(bird.id)] = outcome;

    if (currentIndex >= deck.birds.length - 1) {
      showScore = true;
      deck.scoreVisible = true;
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
    const total = deck.birds.length;
    let correct = 0;
    let answered = 0;
    const missedBirds = [];

    for (const bird of deck.birds) {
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
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'score-missed-chip';
      chip.dataset.birdId = String(bird.id);
      chip.textContent = bird.commonName;
      chip.setAttribute('aria-label', 'Practice ' + bird.commonName + ' again');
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
    const bird = activeDeck().birds[currentIndex];
    if (!bird || bird.measurementsLoaded || bird._measurementsLoading) return;

    bird._measurementsLoading = true;
    const measurements = await fetchMeasurements(bird.scientificName, bird.commonName);
    const storedBird = findBird(deckId, bird.id);
    if (!storedBird) return;

    storedBird._measurementsLoading = false;
    storedBird.measurements = measurements;
    storedBird.measurementsLoaded = true;

    saveState();
    if (activeView === 'quiz' && state.activeDeckId === deckId && activeDeck().birds[currentIndex] && activeDeck().birds[currentIndex].id === bird.id) {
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

    // Any swipe counts as "correct" (front or back), unless the user taps Miss.
    if (absX >= SWIPE_THRESHOLD_PX && absX > absY * 1.2 && elapsed < 1000) {
      suppressClick = true;
      recordResult('correct');
      window.setTimeout(() => { suppressClick = false; }, 0);
      return;
    }
  }

  function setStatus(message, area, isError) {
    const target = area === 'deck' ? deckStatus : searchStatus;
    target.textContent = message || '';
    target.classList.toggle('error', Boolean(isError));
  }

  // Custom photos (web URL or uploaded file)
  function openPhotoDialog(birdId) {
    const deck = activeDeck();
    const bird = deck.birds.find((item) => item.id === birdId);
    if (!bird) return;

    photoTarget = { deckId: deck.id, birdId: bird.id };
    pendingPhoto = null;
    photoLoadToken += 1;

    photoDialogBird.textContent = bird.commonName + (bird.scientificName ? ' · ' + bird.scientificName : '');
    photoUrlInput.value = /^https?:/i.test(bird.imageUrl || '') ? bird.imageUrl : '';
    photoFileInput.value = '';
    photoCreditInput.value = bird.originalPhoto ? (bird.attribution || '') : '';
    photoUrlLoad.disabled = false;
    photoFileInput.disabled = false;
    photoSaveButton.disabled = true;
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

  function closePhotoDialog() {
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
    if (isBusy) photoSaveButton.disabled = true;
  }

  async function onPhotoUrlSubmit(event) {
    event.preventDefault();
    if (!photoTarget) return;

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
      setPhotoDialogStatus('Preview loaded. Tap Save photo to use it.');
    } catch (error) {
      if (token !== photoLoadToken || !photoTarget) return;
      setPhotoDialogStatus((error && error.message) || 'Could not load that image URL.', true);
    } finally {
      if (token === photoLoadToken && photoTarget) {
        setPhotoDialogBusy(false);
        photoSaveButton.disabled = !pendingPhoto;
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
      setPhotoDialogStatus('Photo ready. Tap Save photo to use it.');
    } catch (error) {
      if (token !== photoLoadToken || !photoTarget) return;
      console.warn('Could not process selected image:', error);
      setPhotoDialogStatus('Could not read that image. Try a different photo or format.', true);
    } finally {
      if (token === photoLoadToken && photoTarget) {
        setPhotoDialogBusy(false);
        photoSaveButton.disabled = !pendingPhoto;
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

  function applyPendingPhoto() {
    if (!photoTarget || !pendingPhoto) return;
    const { deckId, birdId } = photoTarget;
    const bird = findBird(deckId, birdId);
    if (!bird) {
      closePhotoDialog();
      return;
    }

    const credit = photoCreditInput.value.trim();
    const isWebUrl = pendingPhoto.kind === 'url';
    const previousSnapshot = currentPhotoSnapshot(bird);
    const previousOriginal = bird.originalPhoto ? { ...bird.originalPhoto } : null;

    if (!bird.originalPhoto) {
      bird.originalPhoto = previousSnapshot;
    }

    bird.imageUrl = pendingPhoto.url;
    // Uploaded data URLs are large, so reuse imageUrl for thumbnails instead of storing a second copy
    bird.thumbUrl = isWebUrl ? pendingPhoto.url : '';
    bird.photoUrl = isWebUrl ? pendingPhoto.url : '';
    bird.attribution = credit || (isWebUrl ? 'Web photo' : 'My photo');
    bird.licenseCode = '';
    bird.sourceUrl = isWebUrl ? pendingPhoto.url : '';

    if (!saveState()) {
      restorePhotoSnapshot(bird, previousSnapshot);
      if (previousOriginal) bird.originalPhoto = previousOriginal;
      else delete bird.originalPhoto;
      setPhotoDialogStatus('Could not save on this device (storage may be full). Try a web URL or smaller image.', true);
      return;
    }

    const name = bird.commonName;
    closePhotoDialog();
    refreshAfterPhotoChange('Updated photo for "' + name + '".');
  }

  function resetBirdPhoto() {
    if (!photoTarget) return;
    const { deckId, birdId } = photoTarget;
    const bird = findBird(deckId, birdId);
    if (!bird || !bird.originalPhoto) {
      closePhotoDialog();
      return;
    }

    const previousSnapshot = currentPhotoSnapshot(bird);
    const previousOriginal = bird.originalPhoto;

    restorePhotoSnapshot(bird, previousOriginal);
    delete bird.originalPhoto;

    if (!saveState()) {
      restorePhotoSnapshot(bird, previousSnapshot);
      bird.originalPhoto = previousOriginal;
      setPhotoDialogStatus('Could not save changes on this device.', true);
      return;
    }

    const name = bird.commonName;
    closePhotoDialog();
    refreshAfterPhotoChange('Restored original photo for "' + name + '".');
  }

  function refreshAfterPhotoChange(message) {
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
                scoreVisible: Boolean(deck.scoreVisible) && birds.length > 0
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
        sourceUrl: String(item.sourceUrl || ('https://www.inaturalist.org/taxa/' + item.id)),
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
