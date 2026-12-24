# TripNest — Travel Booking Platform

**Rhombix Technologies · Web Development · Task 3 · Task 2: Travel Booking System**

TripNest is a responsive, full-stack travel-booking prototype. It brings flight search, hotel discovery, account registration, reservation records, and booking management together in one interface.

> **Important demo notice:** TripNest currently uses a local sample catalogue. A reservation created in this project is a demo record only. It does not contact an airline or hotel, issue a ticket, collect payment, or guarantee real-world availability. Live provider and payment access require approved API credentials and additional booking, identity, and compliance work.

## Features

- Responsive travel landing page with destination cards.
- Flight search by supported airport code and departure date.
- Hotel search by destination, check-in, check-out, and guest count.
- Account registration and sign-in.
- Password hashing using Node.js `scrypt`.
- Server-managed sessions using random tokens stored as hashes in the data file; session cookie is `HttpOnly` and `SameSite=Lax`.
- Create, view, and cancel demo reservations.
- Booking reference, trip dates, guest/traveller totals, and AED price calculation.
- Backend REST endpoints and basic request validation.
- Persistent local JSON datastore, automatically created on the first run.
- A normalized SQL schema blueprint in `database/schema.sql` for a future relational database migration.

## Technology

- **Frontend:** HTML5, CSS3, vanilla JavaScript.
- **Backend:** Node.js built-in HTTP server and Node.js built-in modules.
- **Storage:** local JSON datastore (`storage/tripnest.json`).
- **No third-party Node packages required.**

## Run locally

### 1. Install Node.js

Use Node.js 18.17 or newer. No database server or `npm install` is required.

### 2. Open the project folder

Open the `TripNest-Travel-Booking` folder in VS Code or another IDE.

### 3. Start the server

Open the IDE terminal in the project folder and run:

```bash
npm start
```

Or run the server directly:

```bash
node server.js
```

### 4. Open the app

Visit **http://localhost:3000** in your browser.

The terminal should show:

```text
✦ TripNest is running at http://localhost:3000
Demo inventory is enabled. No real airline, hotel or payment transactions are made.
```

To use another port, set the `PORT` environment variable before starting the server.

## Try the app

1. Choose **Flights** and search `DXB` to `IST`, or choose **Stays** and search for `Dubai`, `Istanbul`, `Bangkok`, `London`, `Malé`, or `Paris`.
2. Create an account with a test email address and a password of at least 8 characters.
3. Select a flight or hotel option to create a demo reservation.
4. Open **My bookings** to view the reservation or cancel it.

Use a test password, not a password reused on another service.

### Supported sample flight routes

The included flight catalogue currently contains these one-way routes:

- DXB ↔ IST
- DXB ↔ BKK
- DXB ↔ LHR
- DXB ↔ MLE
- DXB ↔ CDG

The catalogue is sample data; prices and availability are not live.

## API overview

All application API routes are served by the Node.js backend.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server health and demo mode |
| GET | `/api/airports` | International airport directory; optional `?q=`, `?country=`, `?limit=` filters |
| GET | `/api/airports/:code` | Retrieve a single airport by 3-letter IATA code |
| GET | `/api/destinations` | Destination catalogue; optional `?q=` filter |
| GET | `/api/search?type=flights&from=DXB&to=IST&date=YYYY-MM-DD&travellers=2` | Search sample flight options |
| GET | `/api/search?type=hotels&city=Dubai&checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2` | Search sample hotels |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out and invalidate session |
| GET | `/api/me` | Return current user, if signed in |
| GET | `/api/bookings` | List the signed-in user's reservations |
| POST | `/api/bookings` | Create a demo reservation |
| PATCH | `/api/bookings/:id/cancel` | Cancel a demo reservation |

## Data model

The running prototype stores `users`, `sessions`, `bookings`, `airports`, `destinations`, `flights`, and `hotels` in `storage/tripnest.json`. The file is generated automatically and is excluded from Git.

`database/schema.sql` describes the normalized relational model for a future PostgreSQL migration, including users, sessions, airports, destination and inventory catalogues, and bookings. The SQL file is a design reference; the current runnable server does not execute SQL.

## Project structure

```text
Task-3-Travel-Booking-System/
├── database/
│   └── schema.sql
├── public/
│   ├── images/
│   │   └── destination-fallback.svg
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── src/
│   ├── database.js
│   └── seed.js
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Reset demo data

Stop the server, delete `storage/tripnest.json`, and start the app again. The sample catalogue will be created again automatically. This also removes locally registered demo users and bookings.

## Production / real travel API considerations

The project is deliberately honest about its current demo inventory. To evolve it into a real booking platform, the next implementation stage would be:

1. Replace the JSON store with PostgreSQL or another managed database.
2. Connect a travel supplier such as Amadeus from the backend only; keep provider secrets in environment variables, never in frontend code.
3. Add live offer re-pricing and provider-specific order creation / cancellation flows.
4. Collect the required passenger or guest details and validate supplier responses before showing a confirmed provider booking.
5. Integrate a compliant payment provider, webhook verification, refunds, and transaction records.
6. Add production controls such as HTTPS, CSRF protection, email verification, password reset, stronger rate limiting, monitoring, and backups.

The Amadeus developer documentation describes Flight Offers Search, Flight Offers Price, Flight Create Orders, Hotel List, Hotel Offers Search, and Hotel Booking as separate steps/endpoints. API credentials and production access are not included in this student prototype. See the official [Amadeus code examples](https://amadeus4dev.github.io/developer-guides/examples/code-example/) and [Hotel APIs tutorial](https://admin.developers.amadeus.com/self-service/apis-docs/guides/developer-guides/resources/hotels/).

## Submission checklist

- [ ] Run locally and test both search tabs.
- [ ] Register a demo account and test sign-in/sign-out.
- [ ] Create and cancel demo reservations.
- [ ] Review the source files and personalize the project before submitting.
- [ ] Upload the complete project folder to the `RhombixTechnologies_Tasks` GitHub repository in a separate Task 3 folder.
- [ ] Record the required LinkedIn project explanation video and include the GitHub repository link in the Task 3 submission form.

---

**Built as a learning project for the Rhombix Technologies Web Development Task 3.**
