const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const FALLBACK_IMAGE = '/assets/fallbacks/destination-fallback.svg';

const state = {
  user: null,
  searchType: 'flights',
  lastSearch: null,
  pendingBooking: null,
  authMode: 'login',
  airports: [],
  airportByIata: new Map(),
  airportsLoaded: false,
  airportsError: null,
  airportsPromise: null
};

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`));
}

function money(value) {
  return new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 }).format(value);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function toast(message, type = 'success') {
  const node = document.createElement('div');
  node.className = `toast ${type === 'error' ? 'error' : ''}`;
  node.textContent = message;
  $('#toastRegion').appendChild(node);
  window.setTimeout(() => node.remove(), 4200);
}

function handleImageError(event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = FALLBACK_IMAGE;
}

function setUser(user) {
  state.user = user || null;
  $('#signInButton').textContent = state.user ? `Hi, ${state.user.name.split(' ')[0]}` : 'Sign in';
  $('#createAccountButton').innerHTML = state.user ? 'My trips <span aria-hidden="true">↗</span>' : 'Create account <span aria-hidden="true">↗</span>';
}

function setSearchType(type) {
  state.searchType = type;
  $$('.search-tab').forEach((tab) => {
    const active = tab.dataset.searchType === type;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  $('#flightSearchForm').classList.toggle('hidden', type !== 'flights');
  $('#hotelSearchForm').classList.toggle('hidden', type !== 'hotels');
}

const AIRPORT_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>';

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function splitSearchWords(value) {
  return normalizeSearchText(value).split(/[\s\-/(),.]+/).filter(Boolean);
}

function filterAirportsLocally(airports, query = '', limit = 38) {
  const list = Array.isArray(airports) ? airports : [];
  const q = normalizeSearchText(query);
  if (!q) return list.slice(0, limit);

  const scored = [];
  for (const airport of list) {
    const iata = normalizeSearchText(airport.iata);
    const city = normalizeSearchText(airport.city);
    const name = normalizeSearchText(airport.name);
    const country = normalizeSearchText(airport.country);
    const searchableCountry = country === 'turkey' ? 'turkey turkiye' : country;
    const words = [
      ...splitSearchWords(city),
      ...splitSearchWords(name),
      ...splitSearchWords(searchableCountry)
    ];

    let score = -1;
    if (iata === q) score = 0;
    else if (iata.startsWith(q)) score = 10;
    else if (city === q) score = 15;
    else if (city.startsWith(q) && name.startsWith(q)) score = 18;
    else if (city.startsWith(q)) score = 20;
    else if (name.startsWith(q)) score = 25;
    else if (searchableCountry.startsWith(q)) score = 30;
    else if (words.some((word) => word.startsWith(q))) score = 35;
    else if (q.length >= 2) {
      const combined = `${iata} ${city} ${name} ${searchableCountry}`;
      if (combined.includes(q)) score = 50;
    }

    if (score < 0) continue;
    scored.push({ airport, score });
  }

  scored.sort((a, b) => a.score - b.score || a.airport.city.localeCompare(b.airport.city) || a.airport.iata.localeCompare(b.airport.iata));
  return scored.slice(0, limit).map((entry) => entry.airport);
}

function highlightMatch(text, rawQuery) {
  const source = String(text ?? '');
  const q = normalizeSearchText(rawQuery);
  if (!q) return escapeHTML(source);

  const normChars = [];
  const origStart = [];
  const origEnd = [];
  for (let i = 0; i < source.length; ) {
    const cp = source.codePointAt(i);
    const chLen = cp > 0xffff ? 2 : 1;
    const ch = source.slice(i, i + chLen);
    const norm = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const nc of norm) {
      normChars.push(nc);
      origStart.push(i);
      origEnd.push(i + chLen);
    }
    i += chLen;
  }

  const normStr = normChars.join('');
  const ranges = [];
  let pos = 0;
  while (pos <= normStr.length - q.length) {
    const idx = normStr.indexOf(q, pos);
    if (idx === -1) break;
    const isBoundary = idx === 0 || /[\s\-/(),.]/.test(normStr[idx - 1]);
    if (q.length > 1 || isBoundary) {
      ranges.push([origStart[idx], origEnd[idx + q.length - 1]]);
      pos = idx + q.length;
    } else {
      pos = idx + 1;
    }
  }

  if (!ranges.length) return escapeHTML(source);

  let html = '';
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start < cursor) continue;
    html += escapeHTML(source.slice(cursor, start));
    html += `<mark class="airport-match">${escapeHTML(source.slice(start, end))}</mark>`;
    cursor = end;
  }
  html += escapeHTML(source.slice(cursor));
  return html;
}

function formatAirportLabel(airport) {
  return airport ? `${airport.city} (${airport.iata})` : '';
}

function showFlightValidation(message, invalidInputs = []) {
  const msgEl = $('#flightValidationMessage');
  if (msgEl) {
    msgEl.innerHTML = `<span aria-hidden="true">⚠</span><span>${escapeHTML(message)}</span>`;
    msgEl.classList.remove('hidden');
  }
  for (const inputEl of ['#flightFrom', '#flightTo'].map((sel) => $(sel))) {
    if (!inputEl) continue;
    const isInvalid = invalidInputs.includes(inputEl);
    const fieldEl = inputEl.closest('.location-field');
    fieldEl?.classList.toggle('has-error', isInvalid);
    if (isInvalid) {
      inputEl.setAttribute('aria-invalid', 'true');
      inputEl.setAttribute('aria-describedby', 'flightValidationMessage');
    } else {
      inputEl.removeAttribute('aria-invalid');
      inputEl.removeAttribute('aria-describedby');
    }
  }
}

function clearFlightValidation() {
  const msgEl = $('#flightValidationMessage');
  if (msgEl) {
    msgEl.textContent = '';
    msgEl.classList.add('hidden');
  }
  for (const inputEl of ['#flightFrom', '#flightTo'].map((sel) => $(sel))) {
    if (!inputEl) continue;
    inputEl.closest('.location-field')?.classList.remove('has-error');
    inputEl.removeAttribute('aria-invalid');
    inputEl.removeAttribute('aria-describedby');
  }
}

function resolveAirportCode(inputEl) {
  if (!inputEl) return '';
  const selectedCode = String(inputEl.dataset.iata || '').trim().toUpperCase();
  const rawValue = String(inputEl.value || '').trim();
  const upperValue = rawValue.toUpperCase();

  if (selectedCode && state.airportByIata.has(selectedCode)) {
    const selectedAirport = state.airportByIata.get(selectedCode);
    if (upperValue === selectedCode || rawValue === formatAirportLabel(selectedAirport)) {
      return selectedCode;
    }
  }

  const parenMatch = upperValue.match(/\(([A-Z]{3})\)\s*$/);
  if (parenMatch && state.airportByIata.has(parenMatch[1])) {
    return parenMatch[1];
  }

  if (/^[A-Z]{3}$/.test(upperValue) && state.airportByIata.has(upperValue)) {
    return upperValue;
  }

  const lower = normalizeSearchText(rawValue);
  if (lower) {
    const exactNameOrCity = state.airports.find(
      (airport) => normalizeSearchText(airport.name) === lower || normalizeSearchText(airport.city) === lower
    );
    if (exactNameOrCity) return exactNameOrCity.iata;
  }

  return '';
}

function setAirportInput(inputEl, airport) {
  if (!inputEl) return;
  if (!airport) {
    inputEl.value = '';
    delete inputEl.dataset.iata;
  } else {
    inputEl.value = formatAirportLabel(airport);
    inputEl.dataset.iata = airport.iata;
  }
  const fieldEl = inputEl.closest('.location-field');
  const clearBtn = fieldEl?.querySelector('.airport-clear-btn');
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !inputEl.value.trim());
  }
}

function setupAirportCombobox({ fieldName, inputSelector, dropdownSelector, headerSelector, stateSelector, listboxSelector, clearSelector, getOtherInput, onBeforeOpen }) {
  const input = $(inputSelector);
  const dropdown = $(dropdownSelector);
  const headerEl = $(headerSelector);
  const stateEl = $(stateSelector);
  const listbox = $(listboxSelector);
  const clearBtn = $(clearSelector);
  const fieldEl = input?.closest('.location-field');
  if (!input || !dropdown || !headerEl || !stateEl || !listbox || !fieldEl) return;

  const otherFieldLabel = fieldName === 'from' ? 'To' : 'From';
  let currentOptions = [];
  let activeIndex = -1;
  let debounceTimer = null;
  let abortController = null;
  let requestSeq = 0;

  function isOpen() {
    return !dropdown.classList.contains('hidden');
  }

  function updateClearButton() {
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !input.value.trim());
    }
  }

  function isCommittedSelection() {
    const code = resolveAirportCode(input);
    if (!code) return false;
    const airport = state.airportByIata.get(code);
    return Boolean(airport && input.value.trim() === formatAirportLabel(airport));
  }

  function getSearchQuery() {
    if (isCommittedSelection()) return '';
    return input.value;
  }

  function getBlockedIata() {
    return resolveAirportCode(getOtherInput());
  }

  function positionDropdown() {
    if (dropdown.classList.contains('hidden')) return;
    dropdown.classList.remove('is-flipped', 'is-align-right');
    listbox.style.maxHeight = '';

    const rect = fieldEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;

    if (spaceBelow < 220 && spaceAbove > spaceBelow) {
      dropdown.classList.add('is-flipped');
      listbox.style.maxHeight = `${Math.max(150, Math.min(320, spaceAbove - 56))}px`;
    } else {
      listbox.style.maxHeight = `${Math.max(170, Math.min(320, spaceBelow - 56))}px`;
    }

    if (window.innerWidth > 760 && rect.left + 390 > window.innerWidth - 16) {
      dropdown.classList.add('is-align-right');
    }
  }

  function openDropdown() {
    onBeforeOpen?.();
    dropdown.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
    positionDropdown();
  }

  function closeList() {
    window.clearTimeout(debounceTimer);
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    dropdown.classList.add('hidden');
    dropdown.classList.remove('is-flipped', 'is-align-right');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  }

  function setHeader(text) {
    if (!text) {
      headerEl.textContent = '';
      headerEl.classList.add('hidden');
      return;
    }
    headerEl.textContent = text;
    headerEl.classList.remove('hidden');
  }

  function showState(html, headerText = '') {
    currentOptions = [];
    activeIndex = -1;
    input.removeAttribute('aria-activedescendant');
    listbox.innerHTML = '';
    setHeader(headerText);
    stateEl.innerHTML = html;
    stateEl.classList.remove('hidden');
    openDropdown();
  }

  function showPlaceholderState() {
    showState(
      '<span class="airport-state-title">Start typing to search airports</span>' +
      '<span class="airport-state-sub">Search by city, airport name, country, or 3-letter IATA code (e.g. D, DXB, Islamabad, Paris).</span>'
    );
  }

  function showLoadingState() {
    showState(
      '<div class="airport-loading-row"><span class="airport-spinner" aria-hidden="true"></span><span>Searching airports…</span></div>'
    );
  }

  function showErrorState(queryText) {
    showState(
      '<span class="airport-state-title">Unable to load airport suggestions</span>' +
      '<span class="airport-state-sub">Please check your connection and try again.</span>' +
      `<button type="button" class="airport-retry-btn" data-retry-query="${escapeHTML(queryText)}">Try again</button>`
    );
  }

  function renderOptions(airports, queryText = '', headerText = '') {
    const trimmed = String(queryText || '').trim();
    if (!airports.length) {
      showState(
        '<span class="airport-state-title">No matching airports found</span>' +
        '<span class="airport-state-sub">Try a different city, airport name, country, or 3-letter IATA code.</span>',
        headerText
      );
      return;
    }

    stateEl.innerHTML = '';
    stateEl.classList.add('hidden');
    setHeader(headerText);

    currentOptions = airports;
    const blockedIata = getBlockedIata();
    const selectedCode = resolveAirportCode(input);

    listbox.innerHTML = airports.map((airport, index) => {
      const disabled = airport.iata === blockedIata;
      const isSelected = selectedCode === airport.iata;
      const optionId = `${listbox.id}-opt-${index}`;
      return `
        <li id="${escapeHTML(optionId)}" class="airport-option" role="option" data-index="${index}" data-iata="${escapeHTML(airport.iata)}" aria-selected="${isSelected ? 'true' : 'false'}" ${disabled ? 'aria-disabled="true"' : ''}>
          <span class="airport-option-icon">${AIRPORT_ICON_SVG}</span>
          <div class="airport-option-main">
            <div class="airport-option-name">${highlightMatch(airport.name, trimmed)}</div>
            <div class="airport-option-meta">${highlightMatch(airport.city, trimmed)}, ${highlightMatch(airport.country, trimmed)}</div>
          </div>
          <div class="airport-option-side">
            ${disabled ? `<span class="airport-option-selected">Selected in ${escapeHTML(otherFieldLabel)}</span>` : ''}
            <span class="airport-option-iata">${highlightMatch(airport.iata, trimmed)}</span>
          </div>
        </li>`;
    }).join('');

    const selectedIndex = airports.findIndex((airport) => airport.iata === selectedCode && airport.iata !== blockedIata);
    activeIndex = selectedIndex >= 0 ? selectedIndex : airports.findIndex((airport) => airport.iata !== blockedIata);
    updateActiveOption();
    openDropdown();
  }

  function updateActiveOption() {
    const items = Array.from(listbox.querySelectorAll('.airport-option'));
    items.forEach((item, index) => {
      item.classList.toggle('is-active', index === activeIndex);
    });
    if (activeIndex >= 0 && items[activeIndex]) {
      input.setAttribute('aria-activedescendant', items[activeIndex].id);
      items[activeIndex].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function moveActive(delta) {
    if (!currentOptions.length) return;
    const blockedIata = getBlockedIata();
    const enabledCount = currentOptions.filter((airport) => airport.iata !== blockedIata).length;
    if (!enabledCount) return;

    let next = activeIndex;
    for (let step = 0; step < currentOptions.length; step += 1) {
      next = (next + delta + currentOptions.length) % currentOptions.length;
      if (currentOptions[next].iata !== blockedIata) {
        activeIndex = next;
        updateActiveOption();
        return;
      }
    }
  }

  function moveToEdge(fromEnd = false) {
    if (!currentOptions.length) return;
    const blockedIata = getBlockedIata();
    const indices = currentOptions.map((_, i) => i);
    if (fromEnd) indices.reverse();
    const match = indices.find((i) => currentOptions[i].iata !== blockedIata);
    if (match !== undefined) {
      activeIndex = match;
      updateActiveOption();
    }
  }

  function selectAirportByIndex(index) {
    const airport = currentOptions[index];
    if (!airport) return false;
    if (airport.iata === getBlockedIata()) {
      const message = `Departure and arrival airports must be different — ${airport.city} (${airport.iata}) is already selected in ${otherFieldLabel}.`;
      showFlightValidation(message, [input]);
      return false;
    }
    setAirportInput(input, airport);
    input.dataset.userEdited = 'true';
    clearFlightValidation();
    closeList();
    return true;
  }

  function cacheAirports(list) {
    for (const airport of list) {
      if (!state.airportByIata.has(airport.iata)) {
        state.airportByIata.set(airport.iata, airport);
        state.airports.push(airport);
      }
    }
  }

  async function fetchLiveFallback(queryText, headerText) {
    const seq = ++requestSeq;
    const trimmed = String(queryText || '').trim();

    if (abortController) abortController.abort();
    abortController = new AbortController();
    const { signal } = abortController;

    showLoadingState();

    try {
      if (state.airportsPromise) {
        await state.airportsPromise;
        if (seq !== requestSeq || signal.aborted) return;
        if (state.airportsLoaded) {
          const matches = filterAirportsLocally(state.airports, trimmed, 38);
          renderOptions(matches, trimmed, headerText);
          return;
        }
      }

      const url = trimmed ? `/api/airports?q=${encodeURIComponent(trimmed)}&limit=38` : '/api/airports';
      const data = await api(url, { signal });
      if (seq !== requestSeq || signal.aborted) return;
      const list = data.airports || [];
      cacheAirports(list);
      if (!trimmed && list.length) {
        state.airportsLoaded = true;
        state.airportsError = null;
      }
      renderOptions(list, trimmed, headerText);
    } catch (error) {
      if (error.name === 'AbortError' || seq !== requestSeq) return;
      showErrorState(trimmed);
    }
  }

  function showSuggestions({ allowEmptyDirectory = false } = {}) {
    const committed = isCommittedSelection();
    const rawQuery = committed ? '' : input.value;
    const trimmed = String(rawQuery || '').trim();
    const headerText = committed
      ? `Selected: ${formatAirportLabel(state.airportByIata.get(resolveAirportCode(input)))} · Type to search or choose another`
      : '';

    if (!trimmed && !allowEmptyDirectory) {
      window.clearTimeout(debounceTimer);
      if (abortController) {
        abortController.abort();
        abortController = null;
      }
      requestSeq += 1;
      showPlaceholderState();
      return;
    }

    if (state.airportsLoaded) {
      const matches = filterAirportsLocally(state.airports, trimmed, 38);
      renderOptions(matches, trimmed, headerText);
      return;
    }

    fetchLiveFallback(trimmed, headerText);
  }

  let selectAllOnMouseUp = false;

  input.addEventListener('focus', () => {
    const committed = isCommittedSelection();
    if (committed) {
      input.select();
      selectAllOnMouseUp = true;
    } else {
      selectAllOnMouseUp = false;
    }
    showSuggestions({ allowEmptyDirectory: committed });
  });

  input.addEventListener('mouseup', (event) => {
    if (selectAllOnMouseUp) {
      event.preventDefault();
      selectAllOnMouseUp = false;
    }
  });

  input.addEventListener('blur', () => {
    selectAllOnMouseUp = false;
  });

  input.addEventListener('click', () => {
    if (!isOpen()) {
      const committed = isCommittedSelection();
      showSuggestions({ allowEmptyDirectory: committed });
    }
  });

  input.addEventListener('input', () => {
    input.dataset.userEdited = 'true';
    delete input.dataset.iata;
    clearFlightValidation();
    updateClearButton();
    window.clearTimeout(debounceTimer);

    const trimmed = input.value.trim();
    if (!trimmed) {
      if (abortController) {
        abortController.abort();
        abortController = null;
      }
      requestSeq += 1;
      showPlaceholderState();
      return;
    }

    if (state.airportsLoaded) {
      const matches = filterAirportsLocally(state.airports, trimmed, 38);
      renderOptions(matches, trimmed);
      return;
    }

    showLoadingState();
    debounceTimer = window.setTimeout(() => {
      fetchLiveFallback(trimmed, '');
    }, 90);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen()) {
        showSuggestions({ allowEmptyDirectory: isCommittedSelection() });
      } else {
        moveActive(1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (isOpen()) moveActive(-1);
    } else if (event.key === 'Home' && isOpen() && currentOptions.length) {
      event.preventDefault();
      moveToEdge(false);
    } else if (event.key === 'End' && isOpen() && currentOptions.length) {
      event.preventDefault();
      moveToEdge(true);
    } else if (event.key === 'Enter' && isOpen()) {
      if (event.isComposing) return;
      if (activeIndex >= 0 && currentOptions[activeIndex]) {
        event.preventDefault();
        selectAirportByIndex(activeIndex);
      }
    } else if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      closeList();
    } else if (event.key === 'Tab') {
      closeList();
    }
  });

  listbox.addEventListener('mousedown', (event) => {
    // Keep input focus until click handler completes selection
    event.preventDefault();
  });

  listbox.addEventListener('click', (event) => {
    const option = event.target.closest('.airport-option');
    if (!option) return;
    selectAirportByIndex(Number(option.dataset.index));
  });

  stateEl.addEventListener('click', async (event) => {
    const retryBtn = event.target.closest('.airport-retry-btn');
    if (!retryBtn) return;
    showLoadingState();
    await loadAirports({ force: true });
    showSuggestions({ allowEmptyDirectory: isCommittedSelection() });
    input.focus();
  });

  if (clearBtn) {
    clearBtn.addEventListener('mousedown', (event) => {
      event.preventDefault();
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      input.dataset.userEdited = 'true';
      delete input.dataset.iata;
      clearFlightValidation();
      updateClearButton();
      if (abortController) {
        abortController.abort();
        abortController = null;
      }
      requestSeq += 1;
      showPlaceholderState();
      input.focus();
    });
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest(`[data-airport-field="${fieldName}"]`)) {
      closeList();
    }
  });

  document.addEventListener('focusin', (event) => {
    if (isOpen() && !event.target.closest(`[data-airport-field="${fieldName}"]`)) {
      closeList();
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen()) positionDropdown();
  });

  updateClearButton();

  return { closeList, syncUi: updateClearButton };
}

function setDefaultDates() {
  const today = dateOffset(0);
  $('#flightDate').min = today;
  $('#flightDate').value = dateOffset(7);
  $('#checkIn').min = today;
  $('#checkIn').value = dateOffset(7);
  $('#checkOut').min = dateOffset(1);
  $('#checkOut').value = dateOffset(10);
}

async function loadAirports({ force = false } = {}) {
  if (state.airportsPromise && !force) return state.airportsPromise;

  state.airportsError = null;
  state.airportsPromise = (async () => {
    try {
      const data = await api('/api/airports');
      state.airports = data.airports || [];
      state.airportByIata = new Map(state.airports.map((airport) => [airport.iata, airport]));
      state.airportsLoaded = true;
      state.airportsError = null;
      const fromInput = $('#flightFrom');
      const defaultFrom = state.airportByIata.get('DXB') || state.airports[0];
      if (fromInput && defaultFrom && !fromInput.dataset.iata && fromInput.dataset.userEdited !== 'true') {
        setAirportInput(fromInput, defaultFrom);
      }
    } catch (error) {
      state.airportsLoaded = false;
      state.airportsError = error.message || 'Unable to load airports.';
    } finally {
      state.airportsPromise = null;
    }
  })();

  return state.airportsPromise;
}

async function loadDestinations() {
  try {
    const data = await api('/api/destinations');
    const destinations = data.destinations || [];
    $('#destinationGrid').innerHTML = destinations.map((destination) => `
      <article class="destination-card" role="button" tabindex="0" data-city="${escapeHTML(destination.city)}" aria-label="Explore stays in ${escapeHTML(destination.city)}, ${escapeHTML(destination.country)}">
        <img src="${escapeHTML(destination.image)}" alt="${escapeHTML(destination.alt || `${destination.city}, ${destination.country}`)}" loading="lazy" decoding="async" />
        <span class="destination-tag">${escapeHTML(destination.tag)}</span>
        <div class="destination-card-content"><h3>${escapeHTML(destination.city)}</h3><p>${escapeHTML(destination.description)}</p></div>
        <span class="destination-arrow" aria-hidden="true">↗</span>
      </article>`).join('');

    const cityOptions = $('#cityOptions');
    if (cityOptions && destinations.length) {
      cityOptions.innerHTML = destinations.map((d) => `<option value="${escapeHTML(d.city)}"></option>`).join('');
    }
  } catch (error) {
    $('#destinationGrid').innerHTML = '<p class="section-subtitle">Destinations could not be loaded. Please refresh the page.</p>';
  }
}

function renderEmptyResults(type, search) {
  if (type === 'flights' && search) {
    $('#resultsList').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">✧</div>
        <h3>No flights listed for ${escapeHTML(search.from)} → ${escapeHTML(search.to)}.</h3>
        <p>Both airports are in our directory, but no sample flights are currently scheduled on this route. Try sample routes such as Dubai (DXB) to Istanbul (IST), London (LHR), Bangkok (BKK), Malé (MLE), or Paris (CDG).</p>
      </div>`;
    return;
  }
  const label = type === 'flights' ? 'flight options' : 'stays';
  $('#resultsList').innerHTML = `<div class="empty-state"><div class="empty-state-icon">✧</div><h3>No ${label} found just yet.</h3><p>Try another city or destination from the sample catalogue.</p></div>`;
}

function renderFlights(results, search) {
  if (!results.length) return renderEmptyResults('flights', search);
  $('#resultsList').innerHTML = results.map((flight) => {
    const airlineInitials = flight.airline.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    return `
      <article class="flight-result">
        <div class="flight-airline"><div class="airline-mark">${escapeHTML(airlineInitials)}</div><div><div class="airline-name">${escapeHTML(flight.airline)}</div><div class="airline-code">${escapeHTML(flight.flightNo)} · ${escapeHTML(flight.cabin)}</div></div></div>
        <div class="flight-route">
          <div><div class="route-time">${escapeHTML(flight.departure)}</div><div class="route-city">${escapeHTML(flight.from)} · ${escapeHTML(flight.fromCity || '')}</div></div>
          <div class="route-track"><div class="route-duration">${escapeHTML(flight.duration)}</div><div class="route-line"></div><div class="route-stops">${escapeHTML(flight.stops)}</div></div>
          <div><div class="route-time">${escapeHTML(flight.arrival)}</div><div class="route-city">${escapeHTML(flight.to)} · ${escapeHTML(flight.toCity || '')}</div></div>
        </div>
        <div class="flight-price"><div class="result-price">AED ${money(flight.price)} <small>/ person</small></div><div class="result-price-note">${escapeHTML(flight.badge)} · ${escapeHTML(formatDate(search.date))}</div></div>
        <button class="result-book-button" type="button" data-book-type="flight" data-item-id="${escapeHTML(flight.id)}">Choose flight ↗</button>
      </article>`;
  }).join('');
}

function renderHotels(results, search) {
  if (!results.length) return renderEmptyResults('hotels');
  $('#resultsList').innerHTML = results.map((hotel) => `
    <article class="hotel-result">
      <img class="hotel-result-image" src="${escapeHTML(hotel.image)}" alt="${escapeHTML(hotel.name)} in ${escapeHTML(hotel.city)}" loading="lazy" decoding="async" />
      <div class="hotel-result-info"><div class="hotel-rating">★ ${Number(hotel.rating).toFixed(1)} <span style="color:#788482;font-weight:500">(${money(hotel.reviews)} reviews)</span></div><h3>${escapeHTML(hotel.name)}</h3><div class="hotel-area">${escapeHTML(hotel.area)} · ${escapeHTML(hotel.city)}, ${escapeHTML(hotel.country)}</div><p class="hotel-desc">${escapeHTML(hotel.description)}</p><div class="amenity-list">${hotel.amenities.map((amenity) => `<span class="amenity-pill">${escapeHTML(amenity)}</span>`).join('')}</div></div>
      <div class="hotel-price-side"><div><div class="result-price">AED ${money(hotel.price)} <small>/ night</small></div><div class="result-price-note">${search.nights} night${search.nights > 1 ? 's' : ''} · ${search.guests} guest${search.guests > 1 ? 's' : ''}</div></div><button class="result-book-button" type="button" data-book-type="hotel" data-item-id="${escapeHTML(hotel.id)}">Choose stay ↗</button></div>
    </article>`).join('');
}

async function searchFlights(event) {
  event.preventDefault();
  clearFlightValidation();
  const fromInput = $('#flightFrom');
  const toInput = $('#flightTo');
  const from = resolveAirportCode(fromInput);
  const to = resolveAirportCode(toInput);

  if (!from) {
    showFlightValidation('Select a valid departure airport from the suggestions (city, airport name, or 3-letter IATA code).', [fromInput]);
    fromInput.focus();
    return;
  }
  if (!to) {
    showFlightValidation('Select a valid destination airport from the suggestions (city, airport name, or 3-letter IATA code).', [toInput]);
    toInput.focus();
    return;
  }
  if (from === to) {
    showFlightValidation('Departure and arrival airports must be different. Choose another airport.', [toInput]);
    toInput.focus();
    return;
  }

  if (state.airportByIata.has(from)) setAirportInput(fromInput, state.airportByIata.get(from));
  if (state.airportByIata.has(to)) setAirportInput(toInput, state.airportByIata.get(to));

  const date = $('#flightDate').value;
  const travellers = Number($('#travellers').value);
  try {
    const data = await api(`/api/search?type=flights&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}&travellers=${travellers}`);
    state.lastSearch = { type: 'flight', ...data.search };
    $('#resultsTitle').textContent = `${data.search.fromCity || from} (${from}) to ${data.search.toCity || to} (${to})`;
    $('#resultsSubtitle').textContent = `${data.count} sample option${data.count === 1 ? '' : 's'} · ${formatDate(date)} · ${travellers} traveller${travellers > 1 ? 's' : ''}`;
    renderFlights(data.results, data.search);
    revealResults();
  } catch (error) {
    showFlightValidation(error.message);
    toast(error.message, 'error');
  }
}

async function searchHotels(event) {
  event.preventDefault();
  const city = $('#hotelCity').value.trim();
  const checkIn = $('#checkIn').value;
  const checkOut = $('#checkOut').value;
  const guests = Number($('#hotelGuests').value);
  try {
    const data = await api(`/api/search?type=hotels&city=${encodeURIComponent(city)}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&guests=${guests}`);
    state.lastSearch = { type: 'hotel', ...data.search };
    $('#resultsTitle').textContent = `A stay in ${city}.`;
    $('#resultsSubtitle').textContent = `${data.count} sample stay${data.count === 1 ? '' : 's'} · ${formatDate(checkIn)} – ${formatDate(checkOut)} · ${guests} guest${guests > 1 ? 's' : ''}`;
    renderHotels(data.results, data.search);
    revealResults();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function revealResults() {
  $('#resultsSection').classList.remove('hidden');
  $('#resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openAuth(mode = 'login') {
  setAuthMode(mode);
  $('#authMessage').textContent = '';
  $('#authDialog').showModal();
}

function setAuthMode(mode) {
  state.authMode = mode;
  $$('.auth-switch-button').forEach((button) => button.classList.toggle('active', button.dataset.authMode === mode));
  const registering = mode === 'register';
  $('#authNameRow').classList.toggle('hidden', !registering);
  $('#authName').required = registering;
  $('#authTitle').textContent = registering ? 'Make it yours.' : 'Welcome back.';
  $('#authIntro').textContent = registering ? 'Create an account to keep your trips together.' : 'Sign in to keep your plans close.';
  $('#authSubmitLabel').textContent = registering ? 'Create account' : 'Sign in';
  $('#authPassword').autocomplete = registering ? 'new-password' : 'current-password';
  $('#authMessage').textContent = '';
}

async function submitAuth(event) {
  event.preventDefault();
  const registering = state.authMode === 'register';
  const payload = {
    email: $('#authEmail').value.trim(),
    password: $('#authPassword').value
  };
  if (registering) payload.name = $('#authName').value.trim();
  $('#authSubmitLabel').textContent = 'Please wait…';
  try {
    const data = await api(registering ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    setUser(data.user);
    $('#authDialog').close();
    $('#authForm').reset();
    toast(registering ? 'Your TripNest account is ready.' : `Welcome back, ${data.user.name.split(' ')[0]}.`);
    if (state.pendingBooking) {
      const pending = state.pendingBooking;
      state.pendingBooking = null;
      await createBooking(pending.type, pending.item);
    }
  } catch (error) {
    $('#authMessage').textContent = error.message;
  } finally {
    $('#authSubmitLabel').textContent = registering ? 'Create account' : 'Sign in';
  }
}

async function handleBookingClick(type, itemId) {
  const button = document.querySelector(`[data-book-type="${type}"][data-item-id="${CSS.escape(itemId)}"]`);
  try {
    const list = await api('/api/search?type=' + (type === 'flight' ? 'flights' : 'hotels') + '&' + new URLSearchParams(type === 'flight'
      ? { from: state.lastSearch?.from || 'DXB', to: state.lastSearch?.to || '', date: state.lastSearch?.date || dateOffset(7), travellers: state.lastSearch?.travellers || 1 }
      : { city: state.lastSearch?.city || '', checkIn: state.lastSearch?.checkIn || dateOffset(7), checkOut: state.lastSearch?.checkOut || dateOffset(10), guests: state.lastSearch?.guests || 2 }));
    const item = list.results.find((result) => result.id === itemId);
    if (!item) throw new Error('This option is no longer listed. Search again to refresh results.');
    const bookingContext = type === 'flight'
      ? { ...item, departureDate: state.lastSearch.date, travellers: state.lastSearch.travellers }
      : { ...item, checkIn: state.lastSearch.checkIn, checkOut: state.lastSearch.checkOut, guests: state.lastSearch.guests, rooms: 1 };
    if (!state.user) {
      state.pendingBooking = { type, item: bookingContext };
      openAuth('login');
      $('#authIntro').textContent = 'Sign in or create an account to continue with this demo reservation.';
      return;
    }
    await createBooking(type, bookingContext, button);
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function createBooking(type, item, button) {
  if (!state.user) {
    state.pendingBooking = { type, item };
    return openAuth('login');
  }
  if (button) {
    button.disabled = true;
    button.textContent = 'Saving…';
  }
  const payload = type === 'flight'
    ? { type, itemId: item.id, departureDate: item.departureDate, travellers: item.travellers }
    : { type, itemId: item.id, checkIn: item.checkIn, checkOut: item.checkOut, guests: item.guests, rooms: item.rooms || 1 };
  try {
    const data = await api('/api/bookings', { method: 'POST', body: JSON.stringify(payload) });
    toast(`Demo reservation ${data.booking.reference} confirmed. No real ticket or room was issued.`);
    if (button) button.textContent = 'Saved ✓';
    if (state.lastSearch) await reloadBookingsSilently();
  } catch (error) {
    toast(error.message, 'error');
    if (button) { button.disabled = false; button.textContent = type === 'flight' ? 'Choose flight ↗' : 'Choose stay ↗'; }
  }
}

async function openBookings() {
  if (!state.user) {
    openAuth('login');
    $('#authIntro').textContent = 'Sign in to view and manage your demo reservations.';
    return;
  }
  $('#bookingsDialog').showModal();
  await loadBookings();
}

async function loadBookings() {
  $('#bookingsContent').innerHTML = '<div class="booking-empty">Loading your trips…</div>';
  try {
    const data = await api('/api/bookings');
    if (!data.bookings.length) {
      $('#bookingsContent').innerHTML = '<div class="booking-empty"><strong>No trips saved yet.</strong>Your demo reservations will appear here after you choose a flight or stay.</div>';
      return;
    }
    $('#bookingsContent').innerHTML = data.bookings.map((booking) => {
      const dateLine = booking.type === 'flight'
        ? `${formatDate(booking.travel.departureDate)} · ${booking.travel.travellers} traveller${booking.travel.travellers > 1 ? 's' : ''}`
        : `${formatDate(booking.travel.checkIn)} – ${formatDate(booking.travel.checkOut)} · ${booking.travel.nights} night${booking.travel.nights > 1 ? 's' : ''}`;
      const cancelled = booking.status.startsWith('Cancelled');
      return `<article class="booking-row"><div class="booking-main"><strong>${escapeHTML(booking.itemName)}</strong><div class="booking-meta">${escapeHTML(booking.city)}<br>${escapeHTML(dateLine)}<br>Created ${escapeHTML(formatDate(booking.createdAt.slice(0, 10)))}</div><span class="booking-reference">REF ${escapeHTML(booking.reference)}</span></div><div class="booking-side"><strong>AED ${money(booking.total)}</strong><span class="booking-status" style="color:${cancelled ? '#bd7965' : '#5b9a78'}">${escapeHTML(booking.status)}</span>${cancelled ? '' : `<button class="cancel-booking" type="button" data-cancel-booking="${escapeHTML(booking.id)}">Cancel demo booking</button>`}</div></article>`;
    }).join('') + '<p class="dialog-note">All reservations shown here are local demo records. No airline, hotel, or payment provider has been contacted.</p>';
  } catch (error) {
    $('#bookingsContent').innerHTML = `<div class="booking-empty">${escapeHTML(error.message)}</div>`;
  }
}

async function reloadBookingsSilently() {
  return true;
}

async function cancelBooking(id) {
  try {
    await api(`/api/bookings/${encodeURIComponent(id)}/cancel`, { method: 'PATCH', body: JSON.stringify({}) });
    toast('Demo reservation cancelled.');
    await loadBookings();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function signOut() {
  try {
    await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) });
    setUser(null);
    toast('You have been signed out.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

function setupEvents() {
  let fromCombo = null;
  let toCombo = null;

  fromCombo = setupAirportCombobox({
    fieldName: 'from',
    inputSelector: '#flightFrom',
    dropdownSelector: '#flightFromDropdown',
    headerSelector: '#flightFromHeader',
    stateSelector: '#flightFromState',
    listboxSelector: '#flightFromListbox',
    clearSelector: '#clearFlightFrom',
    getOtherInput: () => $('#flightTo'),
    onBeforeOpen: () => toCombo?.closeList()
  });

  toCombo = setupAirportCombobox({
    fieldName: 'to',
    inputSelector: '#flightTo',
    dropdownSelector: '#flightToDropdown',
    headerSelector: '#flightToHeader',
    stateSelector: '#flightToState',
    listboxSelector: '#flightToListbox',
    clearSelector: '#clearFlightTo',
    getOtherInput: () => $('#flightFrom'),
    onBeforeOpen: () => fromCombo?.closeList()
  });

  $$('.search-tab').forEach((button) => button.addEventListener('click', () => setSearchType(button.dataset.searchType)));
  $('#flightSearchForm').addEventListener('submit', searchFlights);
  $('#hotelSearchForm').addEventListener('submit', searchHotels);
  $('#swapAirports').addEventListener('click', () => {
    const fromEl = $('#flightFrom');
    const toEl = $('#flightTo');
    const fromVal = fromEl.value;
    const fromCode = fromEl.dataset.iata || '';
    const toVal = toEl.value;
    const toCode = toEl.dataset.iata || '';

    fromEl.value = toVal;
    fromEl.dataset.userEdited = 'true';
    if (toCode) fromEl.dataset.iata = toCode;
    else delete fromEl.dataset.iata;

    toEl.value = fromVal;
    toEl.dataset.userEdited = 'true';
    if (fromCode) toEl.dataset.iata = fromCode;
    else delete toEl.dataset.iata;

    clearFlightValidation();
    fromCombo?.syncUi();
    toCombo?.syncUi();
    fromCombo?.closeList();
    toCombo?.closeList();
  });
  $('#checkIn').addEventListener('change', () => {
    const nextDay = new Date(`${$('#checkIn').value}T00:00:00`);
    nextDay.setDate(nextDay.getDate() + 1);
    const local = new Date(nextDay.getTime() - nextDay.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    $('#checkOut').min = local;
    if ($('#checkOut').value <= $('#checkIn').value) $('#checkOut').value = local;
  });
  $('#resultsList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-book-type]');
    if (button) handleBookingClick(button.dataset.bookType, button.dataset.itemId);
  });
  $('#destinationGrid').addEventListener('error', handleImageError, true);
  $('#resultsList').addEventListener('error', handleImageError, true);
  $('#destinationGrid').addEventListener('click', (event) => {
    const card = event.target.closest('[data-city]');
    if (!card) return;
    setSearchType('hotels');
    $('#hotelCity').value = card.dataset.city;
    $('#home').scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => $('#hotelCity').focus({ preventScroll: true }), 450);
  });
  $('#destinationGrid').addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-city]')) {
      event.preventDefault(); event.target.click();
    }
  });
  $('#signInButton').addEventListener('click', () => state.user ? openBookings() : openAuth('login'));
  $('#createAccountButton').addEventListener('click', () => state.user ? openBookings() : openAuth('register'));
  $('#myBookingsNav').addEventListener('click', openBookings);
  $('#footerBookings').addEventListener('click', openBookings);
  $('#authForm').addEventListener('submit', submitAuth);
  $$('.auth-switch-button').forEach((button) => button.addEventListener('click', () => setAuthMode(button.dataset.authMode)));
  $('#closeAuthDialog').addEventListener('click', () => $('#authDialog').close());
  $('#closeBookingsDialog').addEventListener('click', () => $('#bookingsDialog').close());
  $('#signOutButton').addEventListener('click', async () => { await signOut(); $('#bookingsDialog').close(); });
  $('#bookingsContent').addEventListener('click', (event) => {
    const button = event.target.closest('[data-cancel-booking]');
    if (button) cancelBooking(button.dataset.cancelBooking);
  });
  $('#clearResults').addEventListener('click', () => {
    $('#resultsSection').classList.add('hidden');
    $('#resultsList').innerHTML = '';
  });
  $('#ctaSearchButton').addEventListener('click', () => $('#home').scrollIntoView({ behavior: 'smooth' }));
  $('#mobileMenuButton').addEventListener('click', () => {
    const open = $('#mobileMenuButton').getAttribute('aria-expanded') !== 'true';
    $('#mobileMenuButton').setAttribute('aria-expanded', String(open));
    $('.desktop-nav').classList.toggle('open', open);
  });
  $$('.desktop-nav a').forEach((link) => link.addEventListener('click', () => $('.desktop-nav').classList.remove('open')));
  $('#currentYear').textContent = new Date().getFullYear();
}

async function initialise() {
  setDefaultDates();
  setupEvents();
  await Promise.all([loadAirports(), loadDestinations()]);
  try {
    const data = await api('/api/me');
    setUser(data.user);
  } catch (_) {
    setUser(null);
  }
}

initialise();
