/* ==========================================================================
   OPTIONAL FREE-TIER API KEYS
   Leave any key blank ("") and Waypoint automatically falls back to free,
   keyless OpenStreetMap services (Photon / Nominatim / OSRM).

   When you want faster autocomplete or live red/orange/green traffic:
     - Geoapify (free tier, 3,000 req/day):  https://www.geoapify.com
     - LocationIQ (free tier, 5,000 req/day): https://locationiq.com
     - TomTom Traffic (free tier, 2,500 req/day): https://developer.tomtom.com
   NOTE: Never put private billing/admin keys in frontend JS. Restrict free
   browser keys to your domain (waypoint-trips73.vercel.app) in each dashboard.
   ========================================================================== */
window.WAYPOINT_CONFIG = {
  GEOAPIFY_API_KEY: "",
  LOCATIONIQ_API_KEY: "",
  TOMTOM_API_KEY: "bkQZmS58H7NRdm2LiG3Wfr2ZbxirqCZG",
};

/** Single source of truth for map base tiles across all pages. */
window.getBaseMapConfig = function () {
  const key = (window.WAYPOINT_CONFIG && window.WAYPOINT_CONFIG.TOMTOM_API_KEY || "").trim();
  if (key) {
    return {
      provider: "TomTom Maps",
      url: `https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`,
      options: {
        attribution: "&copy; TomTom",
        maxZoom: 22,
        tileSize: 256,
        keepBuffer: 4,
        updateWhenIdle: false,
      },
      testTileUrl: `https://api.tomtom.com/map/1/tile/basic/main/3/4/3.png?key=${encodeURIComponent(key)}`,
    };
  }
  return {
    provider: "Esri World Street Map",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    options: {
      attribution: "Tiles &copy; Esri",
      maxZoom: 19,
    },
    testTileUrl: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/3/3/4",
  };
};
