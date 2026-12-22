/* ==========================================================================
   API — one place that knows how to talk to the Spring Boot backend.
   Change API_BASE if your backend runs on a different port.
   ========================================================================== */
const API_BASE = "https://waypoint-backend-kihr.onrender.com/api";
/**
 * Wrapper around fetch() that:
 *  - prefixes the API base URL
 *  - attaches the JWT (if the user is logged in)
 *  - parses JSON responses
 *  - throws a readable Error on failure, with the backend's message if present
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

  let response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new Error(
      "Could not reach the backend at " + API_BASE +
      ". Is the Spring Boot app running?"
    );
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

// ---- Token storage (localStorage, per-browser) ----
function getToken() { return localStorage.getItem("waypoint_token"); }
function getUser() {
  const raw = localStorage.getItem("waypoint_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("waypoint_user");
    return null;
  }
}
function setSession(token, user) {
  localStorage.setItem("waypoint_token", token);
  localStorage.setItem("waypoint_user", JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem("waypoint_token");
  localStorage.removeItem("waypoint_user");
}
function isLoggedIn() { return !!getToken(); }
