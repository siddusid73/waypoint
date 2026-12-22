/* ==========================================================================
   OPTIONAL FREE-TIER API KEYS
   Leave any key blank ("") and Waypoint automatically falls back to free,
   keyless OpenStreetMap services (Photon / Nominatim / OSRM).

   When you want faster autocomplete or live red/orange/green traffic:
     - Geoapify (free tier, 3,000 req/day):  https://www.geoapify.com
     - LocationIQ (free tier, 5,000 req/day): https://locationiq.com
     - TomTom Traffic (free tier, 2,500 req/day): https://developer.tomtom.com
   NOTE: Never put private billing/admin keys in frontend JS. Restrict free
   browser keys to your domain (siddusid73-waypoint.vercel.app) in each dashboard.
   ========================================================================== */
window.WAYPOINT_CONFIG = {
  GEOAPIFY_API_KEY: "",
  LOCATIONIQ_API_KEY: "",
  TOMTOM_API_KEY: "bkQZmS58H7NRdm2LiG3Wfr2ZbxirqCZG",
};
