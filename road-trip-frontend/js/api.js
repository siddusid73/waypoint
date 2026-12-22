/* ==========================================================================
   API — one place that knows how to talk to the Spring Boot backend.
   Change API_BASE if your backend runs on a different port.
   ========================================================================== */
const API_BASE = "https://waypoint-backend-kihr.onrender.com/api";
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithApiTimeout(url, options, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Wrapper around fetch() that:
 *  - prefixes the API base URL
 *  - attaches the JWT (if the user is logged in)
 *  - retries safe requests (GET and /auth/login) during Render cold starts / 502-504
 *  - parses JSON responses and throws a readable Error on failure
 */
async function apiFetch(path, { method = "GET", body, auth = false, optionalAuth = false } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getToken();
    if (!token) throw new Error("You need to be logged in to do that.");
    headers["Authorization"] = "Bearer " + token;
  } else if (optionalAuth) {
    const token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
  }

  const isSafeToRetry = method === "GET" || path === "/auth/login";
  const maxAttempts = isSafeToRetry ? 3 : 1;
  const retryDelays = [1500, 3500];
  let response = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await fetchWithApiTimeout(
        API_BASE + path,
        {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        },
        25000
      );
      if (isSafeToRetry && [502, 503, 504].includes(response.status) && attempt < maxAttempts) {
        await sleep(retryDelays[attempt - 1] || 3000);
        continue;
      }
      break;
    } catch (networkErr) {
      if (isSafeToRetry && attempt < maxAttempts && navigator.onLine !== false) {
        await sleep(retryDelays[attempt - 1] || 3000);
        continue;
      }
      if (navigator.onLine === false) {
        throw new Error("You appear to be offline. Check your internet connection and try again.");
      }
      throw new Error(
        "The server is waking up or temporarily unreachable. Please wait 30 seconds and try again."
      );
    }
  }

  if (response.status === 204) return null; // No Content (e.g. DELETE)

  let data = null;
  const text = await response.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!response.ok) {
    // A 401, or a 403 with NO message body, means Spring Security rejected the
    // login token itself (expired after 24h, or the account no longer exists).
    // A real permission problem (e.g. editing someone else's trip) comes back
    // as a 403 WITH a message, so it is handled below as a normal error.
    if (auth && (response.status === 401 || (response.status === 403 && !data))) {
      clearSession();
      if (typeof renderNavAuth === "function") renderNavAuth();
      throw new Error("Your login session has expired (sessions last 24 hours). Please log in again, then retry.");
    }
    let message =
      (data && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    if (data && data.fieldErrors && typeof data.fieldErrors === "object") {
      const details = Object.entries(data.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(" · ");
      if (details) message = details;
    }
    throw new Error(message);
  }

  return data;
}

const Api = {
  // ---- Auth ----
  register: (payload) => apiFetch("/auth/register", { method: "POST", body: payload }),
  login: (payload) => apiFetch("/auth/login", { method: "POST", body: payload }),

  // ---- Trips ----
  browseTrips: (params = {}) => {
    const q = new URLSearchParams();
    if (params.keyword) q.set("keyword", params.keyword);
    if (params.tag) q.set("tag", params.tag);
    q.set("page", params.page ?? 0);
    q.set("size", params.size ?? 12);
    return apiFetch("/trips?" + q.toString());
  },
  myTrips: () => apiFetch("/trips/my", { auth: true }),
  getTrip: (id) => apiFetch(`/trips/${id}`, { optionalAuth: true }),
  createTrip: (payload) => apiFetch("/trips", { method: "POST", body: payload, auth: true }),
  updateTrip: (id, payload) => apiFetch(`/trips/${id}`, { method: "PUT", body: payload, auth: true }),
  duplicateTrip: (id) => apiFetch(`/trips/${id}/duplicate`, { method: "POST", auth: true }),
  deleteTrip: (id) => apiFetch(`/trips/${id}`, { method: "DELETE", auth: true }),

  // ---- Stops ----
  addStop: (tripId, payload) => apiFetch(`/trips/${tripId}/stops`, { method: "POST", body: payload, auth: true }),
  updateStop: (tripId, stopId, payload) => apiFetch(`/trips/${tripId}/stops/${stopId}`, { method: "PUT", body: payload, auth: true }),
  deleteStop: (tripId, stopId) => apiFetch(`/trips/${tripId}/stops/${stopId}`, { method: "DELETE", auth: true }),

  // ---- Photos ----
  listPhotos: (stopId) => apiFetch(`/stops/${stopId}/photos`),
  addPhoto: (stopId, url) => apiFetch(`/stops/${stopId}/photos`, { method: "POST", body: { url }, auth: true }),
  deletePhoto: (stopId, photoId) => apiFetch(`/stops/${stopId}/photos/${photoId}`, { method: "DELETE", auth: true }),

  // ---- Comments ----
  listComments: (tripId) => apiFetch(`/trips/${tripId}/comments`),
  addComment: (tripId, payload) => apiFetch(`/trips/${tripId}/comments`, { method: "POST", body: payload, auth: true }),
  updateComment: (tripId, commentId, payload) => apiFetch(`/trips/${tripId}/comments/${commentId}`, { method: "PUT", body: payload, auth: true }),
  deleteComment: (tripId, commentId) => apiFetch(`/trips/${tripId}/comments/${commentId}`, { method: "DELETE", auth: true }),

  // ---- Ratings ----
  rateTrip: (tripId, score) => apiFetch(`/trips/${tripId}/ratings`, { method: "POST", body: { score }, auth: true }),

  // ---- Tags ----
  listTags: () => apiFetch("/tags"),
};

// ---- Silent backend warm-up ping (reduces Render cold-start wait on login/register) ----
function wakeBackendSilently() {
  try {
    fetch(API_BASE + "/tags", { method: "GET", keepalive: true }).catch(() => {});
  } catch { /* non-fatal */ }
}

// ---- Token storage (localStorage, per-browser, guarded against storage errors) ----
function getToken() {
  try { return localStorage.getItem("waypoint_token"); } catch { return null; }
}
function getUser() {
  try {
    const raw = localStorage.getItem("waypoint_user");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    try { localStorage.removeItem("waypoint_user"); } catch { /* ignore */ }
    return null;
  }
}
function setSession(token, user) {
  try {
    localStorage.setItem("waypoint_token", token);
    localStorage.setItem("waypoint_user", JSON.stringify(user));
  } catch { /* storage blocked */ }
}
function clearSession() {
  try {
    localStorage.removeItem("waypoint_token");
    localStorage.removeItem("waypoint_user");
  } catch { /* ignore */ }
}
function isLoggedIn() { return !!getToken(); }
