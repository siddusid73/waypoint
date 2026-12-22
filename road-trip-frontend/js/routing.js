/* ==========================================================================
   ROUTING - real driving directions via OSRM (Open Source Routing Machine).
   No API key. We try the FOSSGIS-hosted server first (the one the OSRM
   project points people to now), then the older demo server as a fallback.

   Usage policy (FOSSGIS): light use only, max ~1 request/second, no scraping,
   and the map must credit "Routes: OSRM / FOSSGIS - Data (c) OpenStreetMap
   contributors" (shown in each page footer). We call it once per trip view.
   Note: the car profile has no live traffic, so times are approximate.
   ========================================================================== */
const ROUTING_SERVERS = [
  "https://routing.openstreetmap.de/routed-car/route/v1/driving/",
  "https://router.project-osrm.org/route/v1/driving/",
];

async function fetchWithTimeout(url, options = {}, ms = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * stops: ordered array of { latitude, longitude } (2+ required).
 * Resolves to { coordinates: [[lat,lng],...], distanceKm, durationMin,
 * server } or null if no server could produce a route. Never throws, so
 * callers can fall back to a straight line.
 */
async function calculateDrivingRoute(stops) {
  if (!stops || stops.length < 2) return null;

  const coordString = stops.map((s) => `${s.longitude},${s.latitude}`).join(";");
  const query = "?overview=full&geometries=geojson&steps=true";

  for (const base of ROUTING_SERVERS) {
    try {
      const response = await fetchWithTimeout(base + coordString + query);
      if (!response.ok) continue; // try the next server
      const data = await response.json();
      if (data.code !== "Ok" || !data.routes || !data.routes.length) continue;

      const route = data.routes[0];
      const steps = extractTurnSteps(route.legs || []);
      return {
        // GeoJSON is [lng, lat]; Leaflet wants [lat, lng]
        coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        distanceKm: Math.round(route.distance / 100) / 10,
        durationMin: Math.round(route.duration / 60),
        steps,
        server: base,
      };
    } catch (err) {
      console.warn("Routing server failed:", base, err);
    }
  }
  return null;
}

/** Converts OSRM maneuver steps into readable turn-by-turn directions. */
function extractTurnSteps(legs) {
  const result = [];
  for (const leg of legs) {
    for (const step of leg.steps || []) {
      const m = step.maneuver || {};
      const type = m.type || "continue";
      const modifier = m.modifier ? ` ${m.modifier}` : "";
      const road = step.name ? ` onto ${step.name}` : "";
      let instruction = "Continue";

      if (type === "depart") instruction = `Head${modifier}${road}`;
      else if (type === "arrive") instruction = "Arrive at destination";
      else if (type === "turn" || type === "end of road" || type === "fork") instruction = `Turn${modifier}${road}`;
      else if (type === "roundabout" || type === "rotary") instruction = `Enter roundabout${m.exit ? " (exit " + m.exit + ")" : ""}${road}`;
      else if (type === "merge") instruction = `Merge${modifier}${road}`;
      else if (type === "new name" || type === "continue") instruction = `Continue${road}`;
      else instruction = `${type}${modifier}${road}`;

      const loc = m.location; // [lng, lat]
      result.push({
        instruction: instruction.charAt(0).toUpperCase() + instruction.slice(1),
        distanceM: Math.round(step.distance || 0),
        durationMin: Math.round((step.duration || 0) / 60),
        lat: loc ? loc[1] : null,
        lng: loc ? loc[0] : null,
      });
    }
  }
  return result;
}

function formatStepDistance(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${meters} m`;
}

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
