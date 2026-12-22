<div align="center">

<img src="road-trip-frontend/road-trip-frontend/favicon.svg" alt="Waypoint Logo" width="64" height="64" />

# Waypoint

### *Into the Open Road* — Full-Stack Road Trip Planning, Discovery & Navigation

[![Live App](https://img.shields.io/badge/Live%20App-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://siddusid73-waypoint.vercel.app/)
[![Backend API](https://img.shields.io/badge/Live%20API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=0b0e0c)](https://waypoint-backend-kihr.onrender.com/api/trips?size=1)
[![Self-Test](https://img.shields.io/badge/Diagnostics-5%2F5%20Green-58c290?style=for-the-badge&logo=checkmarx&logoColor=white)](https://siddusid73-waypoint.vercel.app/diagnostics.html)

![Java 17](https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.4-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Aiven%20SSL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?style=flat-square&logo=docker&logoColor=white)
![Leaflet](https://img.shields.io/badge/Maps-Leaflet%20%2B%20TomTom-199900?style=flat-square&logo=leaflet&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20BCrypt-e3a256?style=flat-square&logo=jsonwebtokens&logoColor=white)
![JUnit 5](https://img.shields.io/badge/Tests-6%2F6%20Passing-25A162?style=flat-square&logo=junit5&logoColor=white)

<br />

<img src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=85" alt="Waypoint — Into the Open Road" width="100%" />

*“The core of a person’s spirit comes from new experiences — go out and live beneath wide skies.”*

**[Explore Live App](https://siddusid73-waypoint.vercel.app/) · [API Status](https://waypoint-backend-kihr.onrender.com/api/trips?size=1) · [Run Self-Test](https://siddusid73-waypoint.vercel.app/diagnostics.html) · [Report a Bug](https://github.com/siddusid73/waypoint/issues)**

</div>

---

## Showcase

<table>
  <tr>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=700&q=80" alt="Into the Wild: Alaska Highway" /><br />
      <strong>Into the Wild</strong><br />
      <sub>Alaska Wilderness · Film Trails</sub>
    </td>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1483347756197-71ef80e95f73?auto=format&fit=crop&w=700&q=80" alt="Walter Mitty Iceland Ring Road" /><br />
      <strong>Walter Mitty</strong><br />
      <sub>Iceland Ring Road · Snow & Glaciers</sub>
    </td>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=700&q=80" alt="Motorcycle Diaries Andes Run" /><br />
      <strong>Motorcycle Diaries</strong><br />
      <sub>Andes & Patagonia · Mountain Passes</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80" alt="Oceans and Beaches" /><br />
      <strong>Oceans & Beaches</strong><br />
      <sub>Coastal Highways & Cliffs</sub>
    </td>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=700&q=80" alt="Deserts and Dunes" /><br />
      <strong>Deserts & Dunes</strong><br />
      <sub>Salt Flats & Starlight Drives</sub>
    </td>
    <td width="33%" align="center">
      <img src="https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=700&q=80" alt="Wildlife and Safari" /><br />
      <strong>Wildlife & Safari</strong><br />
      <sub>National Parks & Forest Passes</sub>
    </td>
  </tr>
</table>

---

## Features

| Category | What's Built |
|---|---|
| **198 Curated World Plans** | Filterable library across 8 worlds (*Mountains, Oceans, Deserts, Wildlife, Trekking, Snow, Open Roads, Heritage*) and **10 Film Trails** (*Into the Wild, Walter Mitty, Wild, ZNMD, Motorcycle Diaries, Dil Chahta Hai, YJHD, Karwaan,* and more). |
| **Unique Real Destination Photos** | Batched Wikipedia / Wikimedia Commons photo resolver fetches a **unique, real-world photo** for every plan, Start pin, End pin, and backdrop — strictly de-duplicated and cached in `localStorage`. |
| **Interactive Maps & Photo Pins** | Crisp **TomTom Maps** tiles (with automatic **Esri World Street Map** fallback), live pulsing GPS blue dot + recenter button, draggable **borderless rounded photo pins**, and automatic **OSRM** road-route distance & duration preview. |
| **Live Navigation & Voice Guidance** | Heading-up rotating map view (`Start` / `Re-center` / `Restart` / `Exit`), directional arrow, **live TomTom Traffic overlay toggle**, and built-in Web Speech (`speechSynthesis`) voice turn guidance. |
| **Fast Search & Nearby Discovery** | Instant autocomplete (**TomTom Search** with Geoapify / LocationIQ / Photon fallbacks) plus nearby **Hotels, Restaurants, Attractions, and Fuel** (~700 ms via TomTom with Photon/Overpass backup). |
| **Full Trip Builder & Management** | 2-step creator with Start/End auto-save, inline **`+`** quick-add stop, **drag-to-reorder stops** (plus mobile ↑/↓ buttons), per-stop delete, cover photos & stop galleries, **Duplicate / Clone trip**, and **Public / Private** visibility. |
| **Social & Planning Tools** | JWT accounts with BCrypt password hashing, 1–5 star ratings (one per user, updatable), **comment create / edit / delete**, and a built-in **fuel cost calculator** (₹/L, km/L, travelers). |
| **Production Reliability** | API timeout + automatic retries on cold starts (`GET` & `/auth/login`), silent backend warm-up on login/register, offline/online status banner, global JS error guards, `localStorage` safety wrappers, Better Stack keep-alive, and a live `diagnostics.html` self-test page. |

---

## Architecture

```mermaid
flowchart LR
    U[Browser] --> V["Vercel\n(HTML / CSS / JS + Leaflet)"]
    V -->|"HTTPS / JSON + JWT"| R["Render (Docker)\nSpring Boot 3.3.4"]
    R -->|"JPA / Hibernate (SSL)"| D[("Aiven MySQL\n8 Tables")]
    V --> T["TomTom APIs\n(Maps · Search · Traffic · Nearby)"]
    V --> O["OSRM\n(Real Driving Routes)"]
    V --> W["Wikipedia / Wikimedia\n(Unique Place Photos)"]
```

### Layer Breakdown (MVC + Stateless JWT)

```text
Controller  ──►  Service (business rules & ownership checks)  ──►  Repository (JPA)  ──►  MySQL
    │
    └── DTOs keep password hashes & internal entities out of API responses
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Vanilla HTML5, CSS3 (Midnight Alpine design system), ES6+ JavaScript — **zero build step**, Leaflet 1.9.4, Lucide Icons, `Instrument Sans` & `Playfair Display` |
| **Backend** | Java 17, Spring Boot 3.3.4 (Web, Data JPA, Security, Validation), Hibernate 6.5, Maven, Lombok, JJWT 0.12.6, BCrypt |
| **Database** | MySQL (Aiven Cloud with `sslMode=REQUIRED`), 8 normalized tables |
| **Maps & Data** | TomTom Maps / Search / Traffic / Nearby, Esri World Street Map (fallback), OSRM (FOSSGIS), Wikipedia / Wikimedia Commons, Photon / Overpass (backups) |
| **Deployment & Ops** | Vercel (Frontend), Render Docker Web Service (Backend), Aiven (MySQL), Better Stack (uptime keep-alive) |
| **Testing** | JUnit 5 + Mockito (6/6 passing unit tests) + live browser self-test (`diagnostics.html`) |

---

## Project Structure

```text
waypoint/
├── README.md
├── .gitignore
├── Source Code_Shaik Siddaiah/
│   └── road-trip-backend/
│       ├── Dockerfile                     # Multi-stage Maven + Temurin 17 JRE build
│       ├── pom.xml
│       └── src/
│           ├── main/java/com/roadtrip/
│           │   ├── config/                # SecurityConfig (JWT rules, CORS, BCrypt)
│           │   ├── controller/            # Auth, Trip, Stop, Photo, Comment, Rating, Tag, User
│           │   ├── dto/                   # Request/response payloads
│           │   ├── exception/             # Custom exceptions + GlobalExceptionHandler
│           │   ├── model/                 # User, Trip, Stop, Photo, Comment, Rating, Tag, Visibility
│           │   ├── repository/            # 7 Spring Data JPA repositories
│           │   ├── security/              # JwtUtil, JwtAuthFilter, CustomUserDetailsService
│           │   └── service/               # Business logic & ownership enforcement
│           ├── main/resources/
│           │   ├── application.properties # Env-var configured DB & JWT settings
│           │   ├── schema.sql
│           │   └── data.sql
│           └── test/java/com/roadtrip/service/
│               ├── TripServiceTest.java       # 4 unit tests
│               └── CommentServiceTest.java    # 2 unit tests
└── road-trip-frontend/
    └── road-trip-frontend/
        ├── favicon.svg                    # Waypoint amber pin logo
        ├── index.html                     # Hero, Film Trails, 8 Worlds, 198 Plans, Live Atlas
        ├── create-trip.html               # 2-step route picker & stop builder
        ├── trip-detail.html               # Map, nav, traffic, photos, reorder, fuel calc, comments
        ├── my-trips.html                  # User's public & private trips
        ├── login.html / register.html     # Split-screen auth pages
        ├── diagnostics.html               # Live 5-point service self-test
        ├── css/style.css                  # Complete Midnight Alpine design system
        └── js/
            ├── config.js                  # Optional keys + single getBaseMapConfig() source
            ├── api.js                     # Retry-hardened API client & JWT session helpers
            ├── catalog.js                 # 198 curated plans + unique Wikipedia photo resolver
            ├── geocode.js                 # TomTom / Geoapify / LocationIQ / Photon / Nominatim
            ├── routing.js                 # OSRM real driving routes & turn steps
            ├── places.js                  # TomTom / Photon / Overpass nearby search
            ├── nav.js                     # Auth bar, scroll motion, crash guards, offline banner
            └── browse.js, create-trip.js, trip-detail.js
```

---

## REST API

Base URL (prod): `https://waypoint-backend-kihr.onrender.com/api`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a new account and return JWT |
| `POST` | `/auth/login` | Public | Authenticate and return JWT (24h expiry) |
| `GET` | `/trips?keyword=&tag=&page=&size=` | Public | Browse and search public trips |
| `GET` | `/trips/my` | JWT | Caller's own trips (public & private) |
| `GET` | `/trips/{id}` | Public* | Full trip with stops, photos, tags & rating (*private visible only to owner) |
| `POST` | `/trips` | JWT | Create a trip |
| `POST` | `/trips/{id}/duplicate` | JWT | Clone a trip (tags, stops & photos) into a private copy |
| `PUT` / `DELETE` | `/trips/{id}` | Owner | Update or delete a trip |
| `GET` / `POST` | `/trips/{tripId}/stops` | Public / Owner | List or add stops |
| `PUT` / `DELETE` | `/trips/{tripId}/stops/{stopId}` | Owner | Edit, reorder, or delete a stop |
| `GET` / `POST` | `/stops/{stopId}/photos` | Public / Owner | List or attach photo URLs |
| `DELETE` | `/stops/{stopId}/photos/{photoId}` | Owner | Remove a stop photo |
| `GET` / `POST` | `/trips/{tripId}/comments` | Public / JWT | List or add comments |
| `PUT` / `DELETE` | `/trips/{tripId}/comments/{commentId}` | Author | Edit or delete your own comment |
| `POST` | `/trips/{tripId}/ratings` | JWT | Create or update 1–5 star rating |
| `GET` | `/trips/{tripId}/ratings/average` | Public | Average score and rating count |
| `GET` | `/tags` | Public | List all tags |
| `GET` | `/users/{id}` | Public | Public user profile |

---

## Database Schema

Eight relational tables managed via Spring Data JPA / Hibernate (`ddl-auto=update`):

- **`users`** — id, name, email (unique), password (BCrypt), bio, avatar_url, created_at
- **`trips`** — id, user_id (FK), title, description, start_location, end_location, total_distance_km, duration_days, visibility (`PUBLIC` / `PRIVATE`), created_at
- **`stops`** — id, trip_id (FK), name, latitude, longitude, description, stop_order, day_number
- **`photos`** — id, stop_id (FK), url
- **`comments`** — id, trip_id (FK), user_id (FK), content, created_at
- **`ratings`** — id, trip_id (FK), user_id (FK), score (unique per user + trip)
- **`tags`** — id, name (unique)
- **`trip_tags`** — trip_id, tag_id (many-to-many)

---

## Local Setup

### Backend (Spring Boot + MySQL)
1. Install **JDK 17** and **MySQL 8+**.
2. Set these environment variables (never commit real secrets):
   ```text
   DB_URL=jdbc:mysql://localhost:3306/roadtrip_db?useSSL=false&serverTimezone=UTC&createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true
   DB_USERNAME=root
   DB_PASSWORD=<your_mysql_password>
   JWT_SECRET=<random_32+_character_secret>
   ```
3. Open `Source Code_Shaik Siddaiah/road-trip-backend` in VS Code (or IntelliJ) and run `RoadTripBackendApplication.java` (or `mvn spring-boot:run`).
4. Optional: import `src/main/resources/data.sql` once for sample trips and demo accounts.

### Frontend
1. Open `road-trip-frontend/road-trip-frontend` in VS Code.
2. Right-click `index.html` → **Open with Live Server** (`http://127.0.0.1:5500`).
3. Optional: point `API_BASE` in `js/api.js` to `http://localhost:8080/api` for local backend testing.
4. Optional: manage your own domain-restricted keys in `js/config.js` (`TOMTOM_API_KEY`, `GEOAPIFY_API_KEY`, `LOCATIONIQ_API_KEY`).

---

## Security & Deployment

- **Environment-based secrets:** Zero hardcoded database credentials or JWT secrets in source or Git history.
- **CORS & Auth:** Locked CORS origins (`siddusid73-waypoint.vercel.app` + local Live Server ports), stateless JWT validation filter, BCrypt hashing, server-side ownership checks, and sanitized error responses.
- **API key hygiene:** `TOMTOM_API_KEY` is domain-whitelisted in the TomTom Developer Portal to `siddusid73-waypoint.vercel.app`.
- **Hosting:** Frontend on **Vercel** (`road-trip-frontend/road-trip-frontend`), Backend container on **Render** (`Source Code_Shaik Siddaiah/road-trip-backend/Dockerfile`), MySQL on **Aiven** (`sslMode=REQUIRED`), uptime keep-alive via **Better Stack**.

---

## Testing

- **Automated unit tests (`6/6` passing):** JUnit 5 + Mockito tests in `src/test/java/com/roadtrip/service/` (`TripServiceTest` & `CommentServiceTest`) — run in VS Code's Testing panel or via `mvn test`.
- **Live browser diagnostics:** Open [`diagnostics.html`](https://siddusid73-waypoint.vercel.app/diagnostics.html) to verify Backend API, Map tiles, Place search, Driving route, and Nearby places end-to-end.

---

## Author & Credits

**Shaik Siddaiah** · Built as part of the MentorMind Menternship Full-Stack program.

- Maps, Search, Traffic & Nearby: [TomTom Developer APIs](https://developer.tomtom.com/) · Fallback tiles: Esri World Street Map
- Routing: [OSRM](https://project-osrm.org/) hosted by [FOSSGIS](https://routing.openstreetmap.de/)
- Destination Photos: [Wikipedia / Wikimedia Commons](https://commons.wikimedia.org/) & [Unsplash](https://unsplash.com/)
- Map Engine & Icons: [Leaflet](https://leafletjs.com/) · [Lucide Icons](https://lucide.dev/)
- Typography: [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) & [Playfair Display](https://fonts.google.com/specimen/Playfair+Display)
