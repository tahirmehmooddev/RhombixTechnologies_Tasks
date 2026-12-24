const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { ensureDatabase, readDatabase, updateDatabase, getAirportByCode, searchAirports } = require('./src/database');
const { createSeedData } = require('./src/seed');

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = 'tripnest_session';
const SESSION_DAYS = 7;
const PUBLIC_DIR = path.join(__dirname, 'public');

ensureDatabase(createSeedData());

const authAttempts = new Map();
const staticWhitelist = new Set(['index.html', 'styles.css', 'app.js', 'images/destination-fallback.svg']);
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const ALLOWED_ASSET_DIRS = new Set(['destinations', 'hotels', 'fallbacks']);
const ALLOWED_ASSET_EXTS = new Set(['.webp', '.jpg', '.jpeg', '.png', '.svg']);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function sendError(res, status, message) {
  return sendJson(res, status, { error: message });
}

function getCookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map((part) => part.trim()).filter(Boolean).map((part) => {
    const index = part.indexOf('=');
    return index < 0 ? [part, ''] : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
  }));
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function currentUser(req) {
  const token = getCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const tokenHash = hashToken(token);
  const db = readDatabase();
  const session = db.sessions.find((item) => item.tokenHash === tokenHash && new Date(item.expiresAt) > new Date());
  if (!session) return null;
  const user = db.users.find((item) => item.id === session.userId);
  return user ? publicUser(user) : null;
}

function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  updateDatabase((db) => {
    db.sessions = db.sessions.filter((session) => new Date(session.expiresAt) > new Date());
    db.sessions.push({ id: crypto.randomUUID(), userId, tokenHash: hashToken(token), expiresAt });
  });
  const secure = isProduction ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`);
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${Buffer.from(derived).toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  const derived = Buffer.from(await scrypt(password, salt, 64));
  const expected = Buffer.from(expectedHex, 'hex');
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

function authRateLimited(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = authAttempts.get(key) || { count: 0, resetAt: now + 10 * 60 * 1000 };
  if (now > record.resetAt) {
    authAttempts.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  record.count += 1;
  authAttempts.set(key, record);
  return record.count > 15;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nightsBetween(checkIn, checkOut) {
  return Math.round((new Date(`${checkOut}T00:00:00Z`) - new Date(`${checkIn}T00:00:00Z`)) / 86400000);
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 40 * 1024) {
        reject(new Error('Request body is too large.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch (_) { reject(new Error('Request body must be valid JSON.')); }
    });
    req.on('error', reject);
  });
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) {
    sendError(res, 401, 'Please sign in to continue.');
    return null;
  }
  return user;
}

function isAllowedAssetPath(requested) {
  let decoded;
  try {
    decoded = decodeURIComponent(requested);
  } catch (_) {
    return false;
  }
  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith('assets/') || normalized.includes('..') || normalized.includes('\\')) return false;
  const parts = normalized.split('/');
  if (parts.length !== 3) return false;
  const [, folder, filename] = parts;
  if (!ALLOWED_ASSET_DIRS.has(folder) || !/^[a-zA-Z0-9._-]+$/.test(filename)) return false;
  return ALLOWED_ASSET_EXTS.has(path.extname(filename).toLowerCase());
}

function serveStatic(pathname, res) {
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const isWhitelisted = staticWhitelist.has(requested);
  const isAsset = isAllowedAssetPath(requested);
  if (!isWhitelisted && !isAsset) {
    return sendError(res, 404, 'Page not found.');
  }
  const filePath = isAsset ? path.resolve(ASSETS_DIR, path.posix.normalize(decodeURIComponent(requested)).slice('assets/'.length)) : path.join(PUBLIC_DIR, requested);
  if (isAsset && !filePath.startsWith(ASSETS_DIR + path.sep)) {
    return sendError(res, 404, 'Page not found.');
  }
  fs.readFile(filePath, (error, content) => {
    if (error) return sendError(res, 404, 'File not found.');
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': contentTypes[ext] || 'application/octet-stream',
      'Cache-Control': requested === 'index.html' ? 'no-cache' : 'public, max-age=3600'
    });
    res.end(content);
  });
}

async function handleRequest(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (!pathname.startsWith('/api/')) return serveStatic(pathname, res);

  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', app: 'TripNest', mode: 'demo-inventory', timestamp: new Date().toISOString() });
  }

  if (method === 'GET' && pathname === '/api/airports') {
    const q = String(url.searchParams.get('q') || '').trim();
    const country = String(url.searchParams.get('country') || '').trim();
    const limitParam = url.searchParams.get('limit');
    if (limitParam !== null && (!Number.isInteger(Number(limitParam)) || Number(limitParam) < 1)) {
      return sendError(res, 400, 'Limit must be a positive whole number.');
    }
    const db = readDatabase();
    const airports = searchAirports(db, q, { country, limit: limitParam ? Number(limitParam) : undefined });
    return sendJson(res, 200, { airports, count: airports.length });
  }

  const airportMatch = pathname.match(/^\/api\/airports\/([^/]+)$/);
  if (method === 'GET' && airportMatch) {
    const code = decodeURIComponent(airportMatch[1]).trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) {
      return sendError(res, 400, 'Airport code must be a valid 3-letter IATA code.');
    }
    const db = readDatabase();
    const airport = getAirportByCode(db, code);
    if (!airport) return sendError(res, 404, 'Airport not found.');
    return sendJson(res, 200, { airport });
  }

  if (method === 'GET' && pathname === '/api/destinations') {
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const db = readDatabase();
    const results = db.destinations.filter((destination) => !q || `${destination.city} ${destination.country} ${destination.code}`.toLowerCase().includes(q));
    return sendJson(res, 200, { destinations: results });
  }

  if (method === 'GET' && pathname === '/api/search') {
    const type = String(url.searchParams.get('type') || 'flights');
    const db = readDatabase();
    if (type === 'flights') {
      const from = String(url.searchParams.get('from') || '').trim().toUpperCase();
      const to = String(url.searchParams.get('to') || '').trim().toUpperCase();
      const fromAirport = getAirportByCode(db, from);
      const toAirport = getAirportByCode(db, to);
      if (!fromAirport || !toAirport) return sendError(res, 400, 'Choose valid departure and arrival airports from the directory.');
      if (from === to) return sendError(res, 400, 'Departure and arrival airports must be different.');
      const date = String(url.searchParams.get('date') || '');
      if (!validDate(date)) return sendError(res, 400, 'Choose a valid departure date.');
      const travellers = Math.min(9, Math.max(1, Number(url.searchParams.get('travellers')) || 1));
      const results = db.flights.filter((flight) => flight.from === from && flight.to === to)
        .map((flight) => ({
          ...flight,
          fromCity: fromAirport.city,
          toCity: toAirport.city,
          fromAirport: fromAirport.name,
          toAirport: toAirport.name,
          date
        }));
      return sendJson(res, 200, {
        type,
        results,
        count: results.length,
        search: { from, to, fromCity: fromAirport.city, toCity: toAirport.city, date, travellers },
        mode: 'demo'
      });
    }
    if (type === 'hotels') {
      const city = String(url.searchParams.get('city') || '').trim();
      const checkIn = String(url.searchParams.get('checkIn') || '');
      const checkOut = String(url.searchParams.get('checkOut') || '');
      const guests = Math.min(12, Math.max(1, Number(url.searchParams.get('guests')) || 2));
      if (!city) return sendError(res, 400, 'Enter a destination to search hotels.');
      if (!validDate(checkIn) || !validDate(checkOut) || nightsBetween(checkIn, checkOut) < 1) return sendError(res, 400, 'Choose valid check-in and check-out dates.');
      const results = db.hotels.filter((hotel) => hotel.city.toLowerCase().includes(city.toLowerCase()) || hotel.country.toLowerCase().includes(city.toLowerCase()));
      return sendJson(res, 200, { type, results, count: results.length, search: { city, checkIn, checkOut, guests, nights: nightsBetween(checkIn, checkOut) }, mode: 'demo' });
    }
    return sendError(res, 400, 'Search type must be flights or hotels.');
  }

  if (method === 'POST' && pathname === '/api/auth/register') {
    if (authRateLimited(req)) return sendError(res, 429, 'Too many attempts. Please try again in a few minutes.');
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (name.length < 2 || name.length > 70) return sendError(res, 400, 'Enter a name between 2 and 70 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return sendError(res, 400, 'Enter a valid email address.');
    if (password.length < 8 || password.length > 100) return sendError(res, 400, 'Password must be at least 8 characters.');
    if (readDatabase().users.some((user) => user.email === email)) return sendError(res, 409, 'An account with this email already exists. Sign in instead.');
    const user = { id: crypto.randomUUID(), name, email, passwordHash: await hashPassword(password), createdAt: new Date().toISOString() };
    updateDatabase((db) => db.users.push(user));
    setSession(res, user.id);
    return sendJson(res, 201, { user: publicUser(user) });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    if (authRateLimited(req)) return sendError(res, 429, 'Too many attempts. Please try again in a few minutes.');
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = readDatabase().users.find((item) => item.email === email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) return sendError(res, 401, 'Email or password is incorrect.');
    setSession(res, user.id);
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    const token = getCookies(req)[SESSION_COOKIE];
    if (token) {
      const tokenHash = hashToken(token);
      updateDatabase((db) => { db.sessions = db.sessions.filter((session) => session.tokenHash !== tokenHash); });
    }
    const secure = isProduction ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
    return sendJson(res, 200, { success: true });
  }

  if (method === 'GET' && pathname === '/api/me') {
    return sendJson(res, 200, { user: currentUser(req) });
  }

  if (method === 'GET' && pathname === '/api/bookings') {
    const user = requireUser(req, res);
    if (!user) return;
    const db = readDatabase();
    const bookings = db.bookings.filter((booking) => booking.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sendJson(res, 200, { bookings });
  }

  if (method === 'POST' && pathname === '/api/bookings') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const type = String(body.type || '');
    const itemId = String(body.itemId || '');
    const db = readDatabase();
    let item;
    let travel = {};
    let total = 0;
    if (type === 'flight') {
      item = db.flights.find((flight) => flight.id === itemId);
      const departureDate = String(body.departureDate || '');
      const travellers = Math.min(9, Math.max(1, Number(body.travellers) || 1));
      if (!validDate(departureDate)) return sendError(res, 400, 'Choose a valid departure date before booking.');
      if (item) {
        const fromAirport = getAirportByCode(db, item.from);
        const toAirport = getAirportByCode(db, item.to);
        const fromCity = fromAirport ? fromAirport.city : item.from;
        const toCity = toAirport ? toAirport.city : item.to;
        total = item.price * travellers;
        travel = { departureDate, travellers, from: item.from, to: item.to, fromCity, toCity };
      }
    } else if (type === 'hotel') {
      item = db.hotels.find((hotel) => hotel.id === itemId);
      const checkIn = String(body.checkIn || '');
      const checkOut = String(body.checkOut || '');
      const guests = Math.min(12, Math.max(1, Number(body.guests) || 2));
      const rooms = Math.min(5, Math.max(1, Number(body.rooms) || 1));
      if (!validDate(checkIn) || !validDate(checkOut) || nightsBetween(checkIn, checkOut) < 1) return sendError(res, 400, 'Choose valid hotel dates before booking.');
      if (item) {
        const nights = nightsBetween(checkIn, checkOut);
        total = item.price * nights * rooms;
        travel = { checkIn, checkOut, nights, guests, rooms };
      }
    } else {
      return sendError(res, 400, 'Booking type must be flight or hotel.');
    }
    if (!item) return sendError(res, 404, 'This item is no longer available in the demo catalogue.');
    const booking = {
      id: crypto.randomUUID(),
      reference: `TN${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: user.id,
      type,
      itemId,
      itemName: type === 'flight' ? `${item.airline} · ${item.flightNo}` : item.name,
      city: type === 'flight' ? `${travel.fromCity} → ${travel.toCity}` : `${item.city}, ${item.country}`,
      itemSnapshot: { ...item },
      travel,
      total,
      currency: 'AED',
      status: 'Confirmed (demo)',
      paymentStatus: 'Not collected — demo project',
      createdAt: new Date().toISOString()
    };
    updateDatabase((data) => data.bookings.push(booking));
    return sendJson(res, 201, { booking });
  }

  const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
  if (method === 'PATCH' && cancelMatch) {
    const user = requireUser(req, res);
    if (!user) return;
    let updated;
    updateDatabase((db) => {
      const booking = db.bookings.find((item) => item.id === cancelMatch[1] && item.userId === user.id);
      if (!booking || booking.status.startsWith('Cancelled')) return;
      booking.status = 'Cancelled (demo)';
      booking.cancelledAt = new Date().toISOString();
      updated = booking;
    });
    if (!updated) return sendError(res, 404, 'Booking not found or already cancelled.');
    return sendJson(res, 200, { booking: updated });
  }

  return sendError(res, 404, 'API endpoint not found.');
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error('TripNest request error:', error);
    if (!res.headersSent) sendError(res, 500, 'An unexpected server error occurred.');
    else res.end();
  });
});

server.listen(PORT, () => {
  console.log(`\n✦ TripNest is running at http://localhost:${PORT}`);
  console.log('  Demo inventory is enabled. No real airline, hotel or payment transactions are made.\n');
});
