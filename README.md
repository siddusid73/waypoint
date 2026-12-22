# Waypoint: Road Trip Sharing Platform

A full-stack web application where people create, browse, rate and discuss road trips anywhere in the world. Users plan a trip stop by stop on a map, see the real driving route, and discover hotels, restaurants, attractions and fuel stations near the route.

**Author:** Shaik Siddaiah
**Built for:** MentorMind Menternship, "Build a Full Stack Web Application that Helps Users Browse and Create Road Trips Around the World"
**Live App:** https://siddusid73-waypoint.vercel.app/
**Live API:** https://waypoint-backend-kihr.onrender.com/api/trips

---

## Contents

1. [What the app does](#1-what-the-app-does)
2. [Tech stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Project structure](#4-project-structure)
5. [Database](#5-database)
6. [REST API](#6-rest-api)
7. [Frontend](#7-frontend)
8. [Free services used](#8-free-services-used)
9. [How to run it (Windows)](#9-how-to-run-it-windows)
10. [Sample data and demo accounts](#10-sample-data-and-demo-accounts)
11. [Testing](#11-testing)
12. [Troubleshooting](#12-troubleshooting)
13. [Known limitations](#13-known-limitations)
14. [Other project documents](#14-other-project-documents)
15. [Credits](#15-credits)

---

## 1. What the app does

| Area | Features |
|---|---|
| **Accounts** | Register, log in, log out. Passwords are stored as BCrypt hashes. Login sessions last 24 hours. |
| **Browse** | Home page with a world map of trip pins, keyword search, tag filters, and trip cards showing route, tags, owner, duration and rating. |
| **Trip detail** | Route map with numbered stops, the **real driving route** along roads, distance and drive time, description, ordered stop list, comments, star rating. |
| **Nearby places** | Buttons for Hotels, Restaurants, Attractions and Fuel. Results appear as a list (with distance from the nearest stop) and as dots on the map. |
| **Create a trip** | Two steps. Step 1: title, description, start and end location (with worldwide place search), duration, distance, tags, public or private. Step 2: add stops by searching any place on Earth or clicking the map. |
| **My trips** | The logged-in user's own trips, public and private, with edit links. |
| **Owner controls** | Only a trip's owner can edit or delete it, or add stops to it. This is enforced on the server. |
| **Ratings** | One rating per user per trip. Rating again updates your score instead of adding another. |
| **Themes** | Three themes, switchable from the navbar: Explorer (light), Premium Midnight (dark), Forest Escape (sage). The choice is remembered. |
| **Self-test page** | `diagnostics.html` checks the backend and every outside service and shows the exact reason for any failure. |

---

## 2. Tech stack

**Backend**

| Piece | Choice |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 3.3.4 (Web, Data JPA, Security, Validation) |
| Database | MySQL (tested on MySQL 9.0, compatible with 8.x) |
| ORM | Hibernate 6.5 through Spring Data JPA |
| Authentication | JWT (jjwt 0.12.6) with BCrypt password hashing |
| Build tool | Maven |
| Boilerplate removal | Lombok |

**Frontend**

| Piece | Choice |
|---|---|
| Languages | Plain HTML, CSS and JavaScript. No framework, no build step, no `npm install`. |
| Maps | Leaflet 1.9.4 with OpenStreetMap tiles |
| Icons | Lucide, plus a hand-made SVG logo |
| Fonts | Fraunces (headlines) and Inter (interface) |
| Dev server | VS Code "Live Server" extension |

---

## 3. Architecture

The project follows **MVC** and is split into two separate programs that talk over HTTP and JSON.

```
Browser (View)  --HTTP/JSON-->  Controller  -->  Service  -->  Repository  -->  MySQL
 road-trip-frontend              (REST          (business      (Spring Data     (Model:
                                 endpoints)      rules)         JPA)             tables)
```

| Layer | Job |
|---|---|
| **Model** | JPA entities that map to database tables. |
| **Repository** | Database access. Spring Data JPA writes the SQL. |
| **Service** | Business rules: ownership checks, average ratings, tag creation. |
| **Controller** | REST endpoints. Accepts and returns JSON. Does no thinking itself. |
| **DTO** | The exact shapes sent in and out, so password hashes and internal objects never leak. |
| **View** | The frontend, which only talks to the API. |

**Security flow:** logging in returns a JWT. The frontend sends it on protected requests as `Authorization: Bearer <token>`. A filter checks it before the request reaches any controller.

---

## 4. Project structure

```
road-trip-backend/
├── pom.xml                         dependency list
├── README.md
└── src/main/
    ├── java/com/roadtrip/
    │   ├── RoadTripBackendApplication.java    start here to run the server
    │   ├── config/        SecurityConfig (which URLs are public, CORS, BCrypt)
    │   ├── security/      JwtUtil, JwtAuthFilter, CustomUserDetailsService
    │   ├── model/         User, Trip, Stop, Photo, Comment, Rating, Tag, Visibility
    │   ├── repository/    7 Spring Data JPA interfaces
    │   ├── dto/           request and response objects, grouped by feature
    │   ├── service/       Auth, User, Trip, Stop, Photo, Comment, Rating, Tag
    │   ├── controller/    Auth, Trip, Stop, Photo, Comment, Rating, Tag, User
    │   └── exception/     custom exceptions and a global JSON error handler
    └── resources/
        ├── application.properties   database and JWT settings
        ├── schema.sql               table definitions (reference or manual import)
        └── data.sql                 sample data

road-trip-frontend/
├── index.html            browse and search
├── trip-detail.html      route, nearby places, comments, rating
├── create-trip.html      two-step create and edit
├── my-trips.html         the user's own trips
├── login.html / register.html
├── diagnostics.html      self-test page
├── css/style.css         all styling, including the three themes
└── js/
    ├── api.js            the only file that knows the backend URL; attaches the JWT
    ├── nav.js            navbar login state, shared helpers
    ├── theme.js          theme switcher
    ├── geocode.js        worldwide place search (Photon)
    ├── routing.js        real driving routes (OSRM)
    ├── places.js         nearby hotels, restaurants, attractions, fuel
    ├── browse.js, trip-detail.js, create-trip.js    page logic
```

---

## 5. Database

Database name: `roadtrip_db`. Eight tables.

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Registered people | id, name, email (unique), password (BCrypt hash), bio, avatar_url, created_at |
| `trips` | One road trip | id, user_id (FK), title, description, start_location, end_location, total_distance_km, duration_days, visibility, created_at |
| `stops` | Pins along a trip | id, trip_id (FK), name, latitude, longitude, description, stop_order, day_number |
| `photos` | Images on a stop (URL only) | id, stop_id (FK), url |
| `comments` | Comments on a trip | id, trip_id (FK), user_id (FK), content, created_at |
| `ratings` | 1 to 5 score; unique per user and trip | id, trip_id (FK), user_id (FK), score |
| `tags` | Labels such as "beach" | id, name (unique) |
| `trip_tags` | Many-to-many link between trips and tags | trip_id, tag_id |

**Relationships:** one user has many trips; one trip has many stops, comments and ratings; one stop has many photos; trips and tags are many-to-many.

Hibernate creates and updates these tables automatically when the app starts (`ddl-auto=update`). `schema.sql` is the same structure written out by hand, for reference or manual import.

---

## 6. REST API

Base URL: `http://localhost:8080/api`. "Auth" means a valid JWT is required.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | No | Create an account, returns a token |
| POST | `/auth/login` | No | Log in, returns a token |
| GET | `/trips?keyword=&tag=&page=&size=` | No | Browse and search public trips |
| GET | `/trips/my` | Yes | The caller's own trips |
| GET | `/trips/{id}` | No | Full trip with stops, tags and rating |
| POST | `/trips` | Yes | Create a trip |
| POST | `/trips/{id}/duplicate` | Yes | Clone a public trip (or your own private trip) into your account as a private copy |
| PUT | `/trips/{id}` | Owner | Update a trip |
| DELETE | `/trips/{id}` | Owner | Delete a trip |
| GET | `/trips/{tripId}/stops` | No | List stops in route order |
| POST | `/trips/{tripId}/stops` | Owner | Add a stop |
| PUT | `/trips/{tripId}/stops/{stopId}` | Owner | Edit or reorder a stop |
| DELETE | `/trips/{tripId}/stops/{stopId}` | Owner | Remove a stop |
| GET | `/stops/{stopId}/photos` | No | List a stop's photos |
| POST | `/stops/{stopId}/photos` | Owner | Attach a photo URL |
| DELETE | `/stops/{stopId}/photos/{photoId}` | Owner | Delete a photo |
| GET | `/trips/{tripId}/comments` | No | List comments, newest first |
| POST | `/trips/{tripId}/comments` | Yes | Add a comment |
| PUT | `/trips/{tripId}/comments/{commentId}` | Author | Edit your own comment |
| DELETE | `/trips/{tripId}/comments/{commentId}` | Author | Delete your own comment |
| POST | `/trips/{tripId}/ratings` | Yes | Rate 1 to 5 (creates or updates) |
| GET | `/trips/{tripId}/ratings/average` | No | Average score and count |
| GET | `/tags` | No | All tags |
| GET | `/users/{id}` | No | Public profile |

**Validation and errors.** Request bodies are validated (required fields, email format, password length, rating 1 to 5). All errors come back as the same JSON shape: `{ timestamp, status, error, message }`.

---

## 7. Frontend

### Pages

| Page | What it does |
|---|---|
| `index.html` | World map with one pin per trip, search box, tag chips, trip grid |
| `trip-detail.html` | Route map, real driving route, distance and time, nearby places, stops, comments, rating, owner edit and delete |
| `create-trip.html` | Step 1 trip details with place search; Step 2 add stops by search or map click |
| `my-trips.html` | Your trips with a public or private badge |
| `login.html`, `register.html` | Authentication |
| `diagnostics.html` | Tests the backend, map tiles, place search, routing and nearby places |

### Design

- **Themes:** Explorer (parchment, pine and rust), Premium Midnight (dark), Forest Escape (sage). Colors are CSS variables in `style.css`, so one stylesheet serves all three. The theme is applied before the page paints, so there is no flash of the wrong theme.
- **Dark map:** Midnight recolors the normal OpenStreetMap tiles with a CSS filter. No second map provider or API key is needed.
- **Motion:** staggered card fade-ins, hero entrance, smooth theme transitions. It respects the "reduce motion" setting.
- **Logo and icons:** a custom two-tone pin logo and Lucide icons.
- **Responsive:** layouts stack on narrow screens.

---

## 8. Free services used

None of these needs an account or API key.

| Service | Used for | Notes |
|---|---|---|
| **OpenStreetMap tiles** | Map images | Light use only. |
| **Photon** (photon.komoot.io) | Place search while typing, and nearby hotels, restaurants, attractions and fuel | Built for type-ahead. Fair use, so requests are debounced. |
| **OSRM** (routing.openstreetmap.de, with router.project-osrm.org as backup) | Real driving routes, distance and time | About 1 request per second. No live traffic, so times are approximate. |
| **Overpass API** (public mirrors) | Backup for nearby places only | Shared servers that are often overloaded, so Photon is tried first. |

If a service is down, the app says so on screen. It does not silently show an empty result. If routing fails, the trip page falls back to a straight dashed line.

Nearby results come from OpenStreetMap, which is community-edited. Coverage is excellent in cities and thinner in remote areas, and it has no live prices, availability or review scores.

---

## 9. How to run it (Windows)

### Prerequisites

| Software | Version | Check |
|---|---|---|
| JDK | 17 | `java -version` |
| MySQL Server | 8 or 9, running as a Windows service | Services app, look for `MySQL80` or `MySQL90` |
| VS Code | Any recent | Extensions: **Extension Pack for Java**, **Spring Boot Extension Pack**, **Live Server** |

If `java -version` shows a different version, that is fine. Select JDK 17 for this project through VS Code's "Java: Configure Java Runtime".

### Step 1: Configure the backend

Open `road-trip-backend/src/main/resources/application.properties` and set your own values:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/roadtrip_db?useSSL=false&serverTimezone=UTC&createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=<your_mysql_password>

app.jwt.secret=<a long random string, 32+ characters>
app.jwt.expiration-ms=86400000
```

- `allowPublicKeyRetrieval=true` prevents the "Public Key Retrieval is not allowed" error on MySQL 8 and 9.
- `createDatabaseIfNotExist=true` means you do not have to create the database by hand.
- Never commit your real password or JWT secret to a public repository.

### Step 2: Start MySQL

Open Services, find your MySQL service, and make sure it says **Running**. If not, right-click it and choose Start. From an Administrator Command Prompt: `net start MySQL90`.

### Step 3: Start the backend

1. In VS Code choose **File, Open Folder**, and select the **`road-trip-backend`** folder itself. It must be the folder that directly contains `pom.xml`.
2. Wait for the status bar to finish loading Java and Maven. The first time this downloads libraries and can take a few minutes.
3. Open `src/main/java/com/roadtrip/RoadTripBackendApplication.java` and click **Run** above `main`.
4. Wait for the last line: `Started RoadTripBackendApplication in ... seconds`.
5. Leave that terminal open. Do not run the app a second time.

Check it: open `http://localhost:8080/api/trips` in a browser. You should see JSON.

### Step 4: Load the sample data (optional)

Open a **new** Command Prompt:

```
"C:\Program Files\MySQL\MySQL Server 9.0\bin\mysql.exe" -u root -p
```

Enter your password, then at the `mysql>` prompt run this, using **forward slashes** in the path:

```
source C:/path/to/road-trip-backend/src/main/resources/data.sql;
```

Type `exit;` when done. Run `data.sql` only once. A second run fails on duplicate ids.

### Step 5: Start the frontend

1. Open the **`road-trip-frontend`** folder in VS Code, the one that directly contains `index.html`.
2. Right-click `index.html` and choose **Open with Live Server**. It opens at about `http://127.0.0.1:5500`.
3. Open `diagnostics.html` the same way to confirm everything is working.

> The frontend talks to `http://localhost:8080/api`. If your backend uses another port, change `API_BASE` at the top of `js/api.js`.

---

## 10. Sample data and demo accounts

`data.sql` loads 3 users, 9 tags, 5 trips (one private), 14 stops, 4 photos, 4 comments and 6 ratings.

| Email | Password |
|---|---|
| asha@example.com | password123 |
| liam@example.com | password123 |
| sofia@example.com | password123 |

The five sample trips are Pacific Coast Highway, Rajasthan Desert Circuit, Tuscany Hill Towns, Ring Road Iceland Adventure, and a private weekend-getaway draft. The private trip is hidden from public browsing.

You can also register your own account on the Sign up page.

---

## 11. Testing

1. **Self-test page:** open `diagnostics.html`. It runs five checks (backend, map tiles, place search, driving route, nearby places) and shows pass or fail with the reason. The footer line shows which folder is being served.
2. **Testing report:** `Road_Trip_Testing_Report.docx` lists 28 manual test cases across authentication, browse and search, trip detail, create and edit, ownership, and responsive layout. The Result column is left for you to fill in as you test.
3. **Quick manual check:**
   - Register or log in.
   - Create a trip, then add two stops.
   - Open the trip and check the route follows roads.
   - Click Hotels or Restaurants under "Nearby along this route".
   - Leave a comment and a rating.
   - Switch themes on a map page.

---

## 12. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `SpringApplication cannot be resolved` | VS Code has the wrong folder open, so it cannot see `pom.xml` | Close the folder and open `road-trip-backend` itself. The Explorer must show `pom.xml` at the top level. |
| `Port 8080 was already in use` | Another copy of the backend is already running | Find it with `netstat -ano \| findstr :8080`, then `taskkill /PID <number> /F`. Or stop the old terminal with Ctrl+C. |
| `Public Key Retrieval is not allowed` | MySQL 8 and 9 login handshake | Add `&allowPublicKeyRetrieval=true` to the database URL. |
| `Access denied for user 'root'` | Wrong password in `application.properties`, or the placeholder was never replaced | Put your real password on the `spring.datasource.password` line. Test it with `mysql.exe -u root -p`. |
| `Could not reach the backend` | Spring Boot is not running | Start it and wait for `Started RoadTripBackendApplication`. |
| Create trip fails with 403, or the message says your session expired | The login token expired (24 hours) | Log out, log in again, and retry. |
| `mysql` is not recognized | MySQL's `bin` folder is not on your PATH | Use the full path to `mysql.exe` in quotes. |
| `source` command fails with `Unknown command '\U'` | Backslashes in the path | Use forward slashes in the path. |
| Old behavior after replacing files | You have several copies of the folder, or the browser cached old scripts | Keep one copy only, then hard-refresh with Ctrl+Shift+R. |
| Place suggestions, routes or nearby places fail | A free outside service is busy or blocked | Open `diagnostics.html` to see which one and why. Wait a minute and retry. |
| `mvnw` not found | The project has no Maven wrapper | Run from VS Code, or install Maven and use `mvn spring-boot:run`. |

---

## 13. Known limitations

- **No password reset** and no email verification.
- **Pagination** is supported by the API, but the browse page requests one large page and shows no page controls.
- **Free services** have fair-use limits and sometimes go down. You can optionally plug in free-tier keys in `road-trip-frontend/road-trip-frontend/js/config.js` (`GEOAPIFY_API_KEY`, `LOCATIONIQ_API_KEY`, and `TOMTOM_API_KEY`) for faster autocomplete and live traffic overlays.
- **Deployment:** Live on **Vercel** (frontend), **Render** (Dockerized Spring Boot backend), and **Aiven** (SSL MySQL).
- **Keep-alive ping (prevent Render free-tier sleep):** Create a free monitor at [UptimeRobot](https://uptimerobot.com) (`HTTP(s)`, every 10 minutes) pointing to `https://waypoint-backend-kihr.onrender.com/api/trips?size=1`.
- **Automated unit tests:** JUnit 5 + Mockito tests live in `Source Code_Shaik Siddaiah/road-trip-backend/src/test/java/com/roadtrip/service/` — run with `mvn test`.

---

## 14. Other project documents

| File | What it contains |
|---|---|
| `Road_Trip_Menternship_Work_Plan.xlsx` | The filled-in work plan and schedule |
| `Road_Trip_Backend_Design_Document.docx` | ER diagram, data dictionary, sample data, and all 20 API endpoints |
| `Road_Trip_UI_Design_Document.docx` | Component breakdown, design system and wireframes |
| `Road_Trip_Testing_Report.docx` | 28 test cases with result columns to fill in |

---

## 15. Credits

- Map data &copy; [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Routing: [OSRM](https://project-osrm.org) hosted by [FOSSGIS](https://routing.openstreetmap.de)
- Place search and nearby places: [Photon](https://photon.komoot.io) by Komoot, with [Overpass API](https://overpass-api.de) as backup
- Maps library: [Leaflet](https://leafletjs.com)
- Icons: [Lucide](https://lucide.dev)
- Fonts: Fraunces and Inter (Google Fonts)
