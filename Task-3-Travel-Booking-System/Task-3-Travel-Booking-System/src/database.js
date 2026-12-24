const fs = require('node:fs');
const path = require('node:path');

const storageDir = path.join(__dirname, '..', 'storage');
const databaseFile = path.join(storageDir, 'tripnest.json');

let airportByIataIndex = new Map();

function normalizeAirportRecord(record) {
  if (!record || typeof record !== 'object') return null;
  const iata = String(record.iata || '').trim().toUpperCase();
  const name = String(record.name || '').trim();
  const city = String(record.city || '').trim();
  const country = String(record.country || '').trim();
  if (!/^[A-Z]{3}$/.test(iata) || !name || !city || !country) return null;
  return { iata, name, city, country };
}

function rebuildAirportIndex(airports) {
  const nextIndex = new Map();
  for (const raw of Array.isArray(airports) ? airports : []) {
    const clean = normalizeAirportRecord(raw);
    if (clean && !nextIndex.has(clean.iata)) {
      nextIndex.set(clean.iata, clean);
    }
  }
  airportByIataIndex = nextIndex;
}

function ensureDatabase(seedData) {
  fs.mkdirSync(storageDir, { recursive: true });
  if (!fs.existsSync(databaseFile)) {
    const initial = { ...seedData };
    const unique = new Map();
    for (const raw of seedData.airports || []) {
      const clean = normalizeAirportRecord(raw);
      if (clean && !unique.has(clean.iata)) unique.set(clean.iata, clean);
    }
    initial.airports = Array.from(unique.values());
    writeDatabase(initial);
    return;
  }

  const db = readDatabase();
  let changed = false;

  if (!Array.isArray(db.users)) { db.users = []; changed = true; }
  if (!Array.isArray(db.sessions)) { db.sessions = []; changed = true; }
  if (!Array.isArray(db.bookings)) { db.bookings = []; changed = true; }
  if (!Array.isArray(db.flights)) { db.flights = seedData.flights || []; changed = true; }
  if (!Array.isArray(db.hotels)) { db.hotels = []; changed = true; }

  // Deduplicate existing airports by unique IATA and seed any missing records
  const existingAirports = Array.isArray(db.airports) ? db.airports : [];
  const airportMap = new Map();
  for (const raw of existingAirports) {
    const clean = normalizeAirportRecord(raw);
    if (clean && !airportMap.has(clean.iata)) {
      airportMap.set(clean.iata, clean);
    } else {
      changed = true;
    }
  }
  for (const raw of seedData.airports || []) {
    const clean = normalizeAirportRecord(raw);
    if (clean && !airportMap.has(clean.iata)) {
      airportMap.set(clean.iata, clean);
      changed = true;
    }
  }
  db.airports = Array.from(airportMap.values());

  // Sync destination catalogue while keeping existing database intact
  const seedDestinations = Array.isArray(seedData.destinations) ? seedData.destinations : [];
  if (JSON.stringify(db.destinations) !== JSON.stringify(seedDestinations)) {
    db.destinations = seedDestinations;
    changed = true;
  }

  // Append missing seed hotels without overwriting existing entries
  const existingHotelIds = new Set(db.hotels.map((hotel) => hotel.id));
  for (const hotel of seedData.hotels || []) {
    if (!existingHotelIds.has(hotel.id)) {
      db.hotels.push(hotel);
      existingHotelIds.add(hotel.id);
      changed = true;
    }
  }

  if (!db.meta || db.meta.version < 2) {
    db.meta = { ...(db.meta || {}), app: 'TripNest', version: 2, updatedAt: new Date().toISOString() };
    changed = true;
  }

  if (changed) {
    writeDatabase(db);
  } else {
    rebuildAirportIndex(db.airports);
  }
}

function readDatabase() {
  try {
    const parsed = JSON.parse(fs.readFileSync(databaseFile, 'utf8'));
    if (Array.isArray(parsed.airports) && airportByIataIndex.size === 0) {
      rebuildAirportIndex(parsed.airports);
    }
    return parsed;
  } catch (error) {
    throw new Error(`Could not read the TripNest database: ${error.message}`);
  }
}

function writeDatabase(data) {
  fs.mkdirSync(storageDir, { recursive: true });
  rebuildAirportIndex(data.airports);
  const tempFile = `${databaseFile}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, databaseFile);
}

function updateDatabase(mutator) {
  const data = readDatabase();
  const result = mutator(data);
  writeDatabase(data);
  return result;
}

function getAirportByCode(db, code) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) return null;
  if (airportByIataIndex.has(normalized)) return airportByIataIndex.get(normalized);
  const list = Array.isArray(db?.airports) ? db.airports : [];
  return list.find((airport) => String(airport.iata).toUpperCase() === normalized) || null;
}

function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function splitSearchWords(value) {
  return normalizeSearchText(value).split(/[\s\-/(),.]+/).filter(Boolean);
}

function searchAirports(db, query = '', options = {}) {
  const airports = Array.isArray(db?.airports) ? db.airports : [];
  const q = normalizeSearchText(query);
  const countryFilter = normalizeSearchText(options.country);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || airports.length || 50));

  const filteredByCountry = countryFilter
    ? airports.filter((a) => normalizeSearchText(a.country) === countryFilter)
    : airports;

  if (!q) {
    return filteredByCountry.slice(0, limit);
  }

  const scored = [];
  for (const airport of filteredByCountry) {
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

module.exports = {
  ensureDatabase,
  readDatabase,
  writeDatabase,
  updateDatabase,
  getAirportByCode,
  searchAirports
};
