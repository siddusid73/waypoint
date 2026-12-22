/* Create/edit trip:
   Step 1: Details + interactive Pickup (Start) / Drop (End) map with live OSRM route preview.
   Step 2: Add/manage extra stops along the way (click, drag, search, or current GPS location). */

let currentTripId = null;
let pendingLatLng = null;
let stopCount = 0;
let stopMap;
let routePickerMap;
let stopMarkersLayer = null;
let step1RouteLayer = null;
let pendingMarker = null;
let userLocationMarker = null;
let step1UserMarker = null;

// Step 1 Pickup / Drop state
let pickerMode = "start"; // "start" | "end"
let startPoint = null;    // { lat, lng, label }
let endPoint = null;      // { lat, lng, label }
let startMarker = null;
let endMarker = null;
let activePlanImage = null;
let activePlanEndImage = null;
let activePlanTitle = null;

const addedStops = [];
const OSM_TILE_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const MAP_ATTRIBUTION = "&copy; OpenStreetMap contributors &copy; CARTO";

function showStep(n) {
  document.querySelectorAll(".step-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById("step-" + n).classList.add("active");

  if (n === 1 && routePickerMap) {
    setTimeout(() => routePickerMap.invalidateSize(), 60);
  }
  if (n === 2 && stopMap) {
    setTimeout(() => {
      stopMap.invalidateSize();
      if (addedStops.length) {
        const group = L.featureGroup(addedStops.map((s) => L.marker([s.latitude, s.longitude])));
        stopMap.fitBounds(group.getBounds().pad(0.25), { maxZoom: 13 });
      } else if (userLocationMarker) {
        stopMap.panTo(userLocationMarker.getLatLng());
      }
    }, 60);
  }
  document.querySelectorAll(".step-pill").forEach((p) => p.classList.remove("active"));
  document.getElementById("step-pill-" + n).classList.add("active");
  if (n === 2) document.getElementById("step-pill-1").classList.add("done");
}

function makePinIcon(kind) {
  const cls = kind === "start" ? "custom-pin pin-start" : "custom-pin pin-end";
  const label = kind === "start" ? "A" : "B";
  return L.divIcon({
    className: "",
    html: `<div class="${cls}"><span>${label}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 34],
  });
}

function makeUserDotIcon() {
  return L.divIcon({ className: "user-dot", iconSize: [16, 16], iconAnchor: [8, 8] });
}

/** Moves a map to the user's live GPS spot and draws a blue "You are here" dot. */
async function centerMapOnUser(map, zoom = 14, isStep1 = false) {
  try {
    const { lat, lon } = await getCurrentBrowserLocation();
    const here = L.latLng(lat, lon);
    map.setView(here, zoom);

    if (isStep1) {
      if (step1UserMarker) map.removeLayer(step1UserMarker);
      step1UserMarker = L.marker(here, { icon: makeUserDotIcon(), interactive: false }).addTo(map);
    } else {
      if (userLocationMarker) map.removeLayer(userLocationMarker);
      userLocationMarker = L.marker(here, { icon: makeUserDotIcon(), interactive: false }).addTo(map);
    }
    return here;
  } catch (err) {
    console.info("Could not center on user location:", err.message);
    return null;
  }
}

/* ----------------------------------------------------- STEP 1: PICKUP / DROP MAP */

function setPickerMode(mode) {
  pickerMode = mode;
  document.getElementById("mode-start-btn").classList.toggle("active", mode === "start");
  document.getElementById("mode-end-btn").classList.toggle("active", mode === "end");
}

function updateClearButtons() {
  const startBtn = document.getElementById("clear-start-btn");
  const endBtn = document.getElementById("clear-end-btn");
  if (startBtn) {
    startBtn.style.display =
      startPoint || document.getElementById("start-location").value.trim() ? "inline-flex" : "none";
  }
  if (endBtn) {
    endBtn.style.display =
      endPoint || document.getElementById("end-location").value.trim() ? "inline-flex" : "none";
  }
}

function clearStartOrEnd(mode) {
  if (mode === "start") {
    startPoint = null;
    if (startMarker && routePickerMap) {
      routePickerMap.removeLayer(startMarker);
      startMarker = null;
    }
    document.getElementById("start-location").value = "";
    setPickerMode("start");
  } else {
    endPoint = null;
    if (endMarker && routePickerMap) {
      routePickerMap.removeLayer(endMarker);
      endMarker = null;
    }
    document.getElementById("end-location").value = "";
    setPickerMode("end");
  }
  document.getElementById("total-distance").value = "";
  updateClearButtons();
  updateStep1RoutePreview();
}

function makePhotoMarkerIcon(kind, label, imgUrl) {
  const shortName = String(label || "").split(",")[0].trim() || "";
  const kindCls = kind === "start" ? "is-start" : kind === "end" ? "is-end" : "is-stop";
  if (imgUrl) {
    return L.divIcon({
      className: "",
      html: `<div class="photo-marker ${kindCls}">
        <div class="photo-marker-frame"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(shortName)}" onerror="this.parentElement.style.display='none'" /></div>
        <div class="photo-marker-pointer"></div>
        <div class="photo-marker-name">${escapeHtml(shortName)}</div>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }
  return L.divIcon({
    className: "",
    html: `<div class="photo-marker ${kindCls}">
      <div class="photo-marker-dot"></div>
      ${shortName ? `<div class="photo-marker-name">${escapeHtml(shortName)}</div>` : ""}
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function getDistinctCategoryPhoto(category, avoidUrl) {
  const pool = (window.WAYPOINT_CATALOG || [])
    .filter((p) => p.category === category && p.image && p.image !== avoidUrl)
    .map((p) => p.image);
  return pool[0] || "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80";
}

async function setStartOrEnd(mode, latlng, knownLabel = null, autoZoom = false, popupImg = null) {
  const label = knownLabel || (await reverseGeocode(latlng.lat, latlng.lng));
  const imgToUse = popupImg || (mode === "start" ? activePlanImage : activePlanEndImage || activePlanImage);
  const icon = makePhotoMarkerIcon(mode, label, imgToUse);

  if (mode === "start") {
    startPoint = { lat: latlng.lat, lng: latlng.lng, label };
    document.getElementById("start-location").value = label;
    if (startMarker) {
      startMarker.setLatLng(latlng);
      startMarker.setIcon(icon);
    } else {
      startMarker = L.marker(latlng, { icon, draggable: true }).addTo(routePickerMap);
      startMarker.on("dragend", async () => {
        const moved = startMarker.getLatLng();
        await setStartOrEnd("start", moved, null, false, activePlanImage);
      });
    }
  } else {
    endPoint = { lat: latlng.lat, lng: latlng.lng, label };
    document.getElementById("end-location").value = label;
    if (endMarker) {
      endMarker.setLatLng(latlng);
      endMarker.setIcon(icon);
    } else {
      endMarker = L.marker(latlng, { icon, draggable: true }).addTo(routePickerMap);
      endMarker.on("dragend", async () => {
        const moved = endMarker.getLatLng();
        await setStartOrEnd("end", moved, null, false, activePlanEndImage || activePlanImage);
      });
    }
  }

  if (autoZoom) routePickerMap.flyTo(latlng, 12, { duration: 0.6 });
  updateClearButtons();
  updateStep1RoutePreview();
}

async function updateStep1RoutePreview() {
  if (!step1RouteLayer) return;
  step1RouteLayer.clearLayers();
  const previewEl = document.getElementById("step1-route-preview");

  if (!startPoint || !endPoint) {
    previewEl.innerHTML = "";
    return;
  }

  previewEl.innerHTML = `<div class="route-info-badge"><span class="spinner"></span>Calculating road route…</div>`;
  const route = await calculateDrivingRoute([
    { latitude: startPoint.lat, longitude: startPoint.lng },
    { latitude: endPoint.lat, longitude: endPoint.lng },
  ]);

  if (route) {
    L.polyline(route.coordinates, { color: "#a8512f", weight: 4, opacity: 0.9 }).addTo(step1RouteLayer);
    routePickerMap.fitBounds(L.latLngBounds(route.coordinates), {
      paddingTopLeft: [72, 108],
      paddingBottomRight: [72, 36],
    });
    document.getElementById("total-distance").value = route.distanceKm;
    previewEl.innerHTML = `
      <div class="route-info-badge">
        <span class="seg"><svg data-lucide="route"></svg>Road route: <strong>${route.distanceKm} km</strong></span>
        <span class="seg"><svg data-lucide="clock"></svg>~<strong>${formatDuration(route.durationMin)}</strong> driving</span>
      </div>`;
    if (window.lucide) lucide.createIcons();
  } else {
    const line = [[startPoint.lat, startPoint.lng], [endPoint.lat, endPoint.lng]];
    L.polyline(line, { color: "#a8512f", weight: 3, dashArray: "6 6" }).addTo(step1RouteLayer);
    routePickerMap.fitBounds(L.latLngBounds(line), {
      paddingTopLeft: [72, 108],
      paddingBottomRight: [72, 36],
    });
    previewEl.innerHTML = `<p class="field-hint">Couldn't reach routing service — straight-line preview shown.</p>`;
  }
}

function initRoutePickerMap(autoCenterOnUser = true) {
  routePickerMap = L.map("route-picker-map", {
    attributionControl: true,
    minZoom: 2,
    maxBounds: [[-85, -180], [85, 180]],
    maxBoundsViscosity: 1.0,
  }).setView([20.59, 78.96], 4);
  routePickerMap.attributionControl.setPrefix(false);
  routePickerMap.attributionControl.setPosition("bottomleft");

  L.tileLayer(OSM_TILE_URL, { attribution: MAP_ATTRIBUTION, subdomains: "abcd", maxZoom: 20 }).addTo(routePickerMap);
  step1RouteLayer = L.layerGroup().addTo(routePickerMap);

  if (autoCenterOnUser) {
    centerMapOnUser(routePickerMap, 13, true);
  }

  routePickerMap.on("click", async (e) => {
    await setStartOrEnd(pickerMode, e.latlng, null, false);
    // Smooth UX like Rapido/Uber: after setting Start, auto-switch to End!
    if (pickerMode === "start" && !endPoint) {
      setPickerMode("end");
    }
  });
}

/* ----------------------------------------------------------- STEP 2: STOPS MAP */

function initStopMap(autoCenterOnUser = true) {
  stopMap = L.map("stop-map", {
    attributionControl: true,
    minZoom: 2,
    maxBounds: [[-85, -180], [85, 180]],
    maxBoundsViscosity: 1.0,
  }).setView([20.59, 78.96], 4);
  stopMap.attributionControl.setPrefix(false);
  stopMap.attributionControl.setPosition("bottomleft");
  L.tileLayer(OSM_TILE_URL, { attribution: MAP_ATTRIBUTION, subdomains: "abcd", maxZoom: 20 }).addTo(stopMap);
  stopMarkersLayer = L.layerGroup().addTo(stopMap);

  if (autoCenterOnUser) {
    centerMapOnUser(stopMap, 14, false);
  }

  stopMap.on("click", (e) => placePendingMarker(e.latlng));

  window.__clearPendingMarker = () => {
    if (pendingMarker) stopMap.removeLayer(pendingMarker);
    pendingMarker = null;
  };
}

function placePendingMarker(latlng) {
  pendingLatLng = latlng;
  if (pendingMarker) {
    pendingMarker.setLatLng(latlng);
  } else {
    pendingMarker = L.marker(latlng, { opacity: 0.9, draggable: true }).addTo(stopMap);
    pendingMarker.on("dragend", async () => {
      const moved = pendingMarker.getLatLng();
      pendingLatLng = moved;
      const label = await reverseGeocode(moved.lat, moved.lng);
      document.getElementById("stop-name").value = label.split(",")[0];
    });
  }
  document.getElementById("add-stop-btn").disabled = false;
  document.getElementById("add-stop-btn").textContent = "Add this stop";
}

function redrawSavedStopMarkers() {
  if (!stopMarkersLayer) return;
  stopMarkersLayer.clearLayers();
  addedStops.forEach((s, i) => {
    L.marker([s.latitude, s.longitude])
      .addTo(stopMarkersLayer)
      .bindPopup(`${i + 1}. ${escapeHtml(s.name)}`);
  });
}

function initPlaceSearch() {
  const input = document.getElementById("place-search");
  const list = document.getElementById("place-search-list");

  attachGeocodeAutocomplete(input, list, (result) => {
    const latlng = L.latLng(result.lat, result.lon);
    stopMap.flyTo(latlng, 13, { duration: 0.8 });
    placePendingMarker(latlng);

    const shortName = result.displayName.split(",")[0];
    const nameInput = document.getElementById("stop-name");
    if (!nameInput.value.trim()) nameInput.value = shortName;
    input.value = result.displayName;
  });
}

function initLocationFieldAutocomplete(inputId, listId, mode) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);
  attachGeocodeAutocomplete(input, list, async (result) => {
    input.value = result.displayName;
    await setStartOrEnd(mode, L.latLng(result.lat, result.lon), result.displayName, true);
    if (mode === "start" && !endPoint) setPickerMode("end");
  });
}

function renderStopDraftList(stops) {
  const el = document.getElementById("stop-draft-list");
  if (!stops.length) {
    el.innerHTML = `<li style="color:var(--sage); list-style:none;">No stops added yet.</li>`;
    return;
  }
  el.innerHTML = stops
    .map(
      (s, i) => `
      <li class="stop-draft">
        <div class="idx">${i + 1}</div>
        <div class="info">
          <strong>${escapeHtml(s.name)}</strong>
          <span>${s.dayNumber ? "Day " + s.dayNumber + " · " : ""}${s.latitude.toFixed(3)}, ${s.longitude.toFixed(3)}</span>
        </div>
        <button type="button" class="remove-stop-btn" data-stop-id="${s.id}" data-idx="${i}">Remove</button>
      </li>`
    )
    .join("");

  el.querySelectorAll(".remove-stop-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const stopId = Number(btn.dataset.stopId);
      const idx = Number(btn.dataset.idx);
      if (!confirm("Remove this stop from the trip?")) return;
      btn.disabled = true;
      try {
        await Api.deleteStop(currentTripId, stopId);
        addedStops.splice(idx, 1);
        stopCount = addedStops.length;
        renderStopDraftList(addedStops);
        redrawSavedStopMarkers();
      } catch (err) {
        btn.disabled = false;
        alert(err.message);
      }
    });
  });
}

async function handleAddStop() {
  const name = document.getElementById("stop-name").value.trim();
  if (!name) { alert("Give this stop a name first."); return; }
  if (!pendingLatLng) { alert("Click the map to choose a location first."); return; }

  const btn = document.getElementById("add-stop-btn");
  btn.disabled = true;
  btn.textContent = "Saving stop…";

  const payload = {
    name,
    latitude: pendingLatLng.lat,
    longitude: pendingLatLng.lng,
    description: document.getElementById("stop-description").value.trim(),
    stopOrder: stopCount + 1,
    dayNumber: document.getElementById("stop-day").value ? Number(document.getElementById("stop-day").value) : null,
  };

  try {
    const saved = await Api.addStop(currentTripId, payload);
    addedStops.push(saved);
    stopCount = addedStops.length;
    renderStopDraftList(addedStops);
    redrawSavedStopMarkers();

    window.__clearPendingMarker();
    pendingLatLng = null;

    document.getElementById("stop-name").value = "";
    document.getElementById("stop-day").value = "";
    document.getElementById("stop-description").value = "";
    btn.disabled = true;
    btn.textContent = "Click the map first";
  } catch (err) {
    btn.disabled = false;
    btn.textContent = "Add this stop";
    alert(err.message);
  }
}

async function handleStep1Submit(e) {
  e.preventDefault();
  const alertBox = document.getElementById("alert-box");
  const submitBtn = document.getElementById("step1-submit");
  const wasNewTrip = !currentTripId;

  const tagNames = document
    .getElementById("tags").value.split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const payload = {
    title: document.getElementById("title").value.trim(),
    description: document.getElementById("description").value.trim(),
    startLocation: document.getElementById("start-location").value.trim(),
    endLocation: document.getElementById("end-location").value.trim(),
    durationDays: document.getElementById("duration-days").value ? Number(document.getElementById("duration-days").value) : null,
    totalDistanceKm: document.getElementById("total-distance").value ? Number(document.getElementById("total-distance").value) : null,
    visibility: document.getElementById("visibility").value,
    tagNames,
  };

  submitBtn.disabled = true;
  const origText = submitBtn.textContent;
  submitBtn.textContent = "Saving…";

  try {
    const trip = currentTripId
      ? await Api.updateTrip(currentTripId, payload)
      : await Api.createTrip(payload);
    currentTripId = trip.id;
    document.getElementById("finish-btn").href = `trip-detail.html?id=${trip.id}`;

    // Auto-save Start & End pins as stops on a brand-new trip so the driving route renders immediately!
    if (wasNewTrip && !addedStops.length) {
      if (startPoint) {
        const s1 = await Api.addStop(currentTripId, {
          name: startPoint.label.split(",")[0] || "Start",
          latitude: startPoint.lat,
          longitude: startPoint.lng,
          description: "Starting point",
          stopOrder: 1,
          dayNumber: 1,
        });
        // Attach the curated plan's scenic photo so it immediately becomes the trip cover!
        if (activePlanImage) {
          try { await Api.addPhoto(s1.id, activePlanImage); } catch { /* non-fatal */ }
        }
        addedStops.push(s1);
      }
      if (endPoint) {
        const s2 = await Api.addStop(currentTripId, {
          name: endPoint.label.split(",")[0] || "Destination",
          latitude: endPoint.lat,
          longitude: endPoint.lng,
          description: "Destination",
          stopOrder: addedStops.length + 1,
          dayNumber: payload.durationDays || null,
        });
        if (activePlanEndImage && activePlanEndImage !== activePlanImage) {
          try { await Api.addPhoto(s2.id, activePlanEndImage); } catch { /* non-fatal */ }
        }
        addedStops.push(s2);
      }
      stopCount = addedStops.length;
      renderStopDraftList(addedStops);
      redrawSavedStopMarkers();
    }

    alertBox.style.display = "none";
    showStep(2);
  } catch (err) {
    showAlert(alertBox, err.message, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = origText;
  }
}

async function prefillForEdit(tripId) {
  try {
    const trip = await Api.getTrip(tripId);
    const user = getUser();
    if (!user || user.userId !== trip.ownerId) {
      document.getElementById("form-wrap").innerHTML =
        `<div class="empty-state">You do not have permission to edit this trip. <a href="index.html">Back to Browse</a></div>`;
      return;
    }

    document.getElementById("page-title").textContent = "Edit trip";
    document.getElementById("step1-submit").textContent = "Save changes →";
    document.getElementById("title").value = trip.title;
    document.getElementById("description").value = trip.description ?? "";
    document.getElementById("start-location").value = trip.startLocation ?? "";
    document.getElementById("end-location").value = trip.endLocation ?? "";
    document.getElementById("duration-days").value = trip.durationDays ?? "";
    document.getElementById("total-distance").value = trip.totalDistanceKm ?? "";
    document.getElementById("visibility").value = trip.visibility;
    document.getElementById("tags").value = (trip.tags || []).join(", ");

    currentTripId = trip.id;
    document.getElementById("finish-btn").href = `trip-detail.html?id=${trip.id}`;

    // Restore existing stops onto the draft list and Step 2 map
    addedStops.length = 0;
    (trip.stops || []).forEach((s) => addedStops.push(s));
    stopCount = addedStops.length;
    renderStopDraftList(addedStops);
    redrawSavedStopMarkers();

    // If the trip has 2+ stops, preview its start/end pins on the Step 1 map too
    if (addedStops.length >= 1) {
      const first = addedStops[0];
      await setStartOrEnd("start", L.latLng(first.latitude, first.longitude), trip.startLocation || first.name, false);
    }
    if (addedStops.length >= 2) {
      const last = addedStops[addedStops.length - 1];
      await setStartOrEnd("end", L.latLng(last.latitude, last.longitude), trip.endLocation || last.name, false);
    }
  } catch (err) {
    alert("Could not load this trip for editing: " + err.message);
  }
}

async function loadCuratedPlanOnMap(plan) {
  const previewEl = document.getElementById("step1-route-preview");
  previewEl.innerHTML = `<div class="route-info-badge"><span class="spinner"></span>Locating ${escapeHtml(plan.startLocation)} &amp; ${escapeHtml(plan.endLocation)} on map…</div>`;

  // Resolve real coordinates + unique real photos for Start, End, and backdrop/aside in parallel!
  const avoidUrls = new Set();
  const [startRes, endRes, startPhoto, endPhoto, landmarkPhoto] = await Promise.all([
    geocodePlaceOnce(plan.startLocation),
    geocodePlaceOnce(plan.endLocation),
    window.WaypointPhotos ? window.WaypointPhotos.resolvePlacePhoto(plan.startLocation) : null,
    window.WaypointPhotos ? window.WaypointPhotos.resolvePlacePhoto(plan.endLocation) : null,
    window.WaypointPhotos && plan.wikiTitle ? window.WaypointPhotos.resolvePlacePhoto(plan.wikiTitle) : null,
  ]);

  if (startPhoto) {
    activePlanImage = startPhoto;
    avoidUrls.add(startPhoto);
  }
  if (endPhoto && !avoidUrls.has(endPhoto)) {
    activePlanEndImage = endPhoto;
    avoidUrls.add(endPhoto);
  } else if (landmarkPhoto && !avoidUrls.has(landmarkPhoto)) {
    activePlanEndImage = landmarkPhoto;
    avoidUrls.add(landmarkPhoto);
  }

  // Pick a distinct photo for the full-page backdrop & right aside card when available
  const asideImg =
    (landmarkPhoto && landmarkPhoto !== activePlanImage && landmarkPhoto !== activePlanEndImage && landmarkPhoto) ||
    activePlanEndImage ||
    activePlanImage;
  const backdrop = document.querySelector(".page-backdrop");
  if (backdrop && (activePlanImage || landmarkPhoto)) {
    const bgUrl = landmarkPhoto || activePlanImage;
    backdrop.style.backgroundImage =
      `linear-gradient(180deg, rgba(8, 13, 17, 0.72) 0%, rgba(8, 13, 17, 0.86) 45%, rgba(8, 13, 17, 0.96) 100%), url('${bgUrl}')`;
  }
  const imgEl = document.getElementById("aside-photo-img");
  if (imgEl && asideImg) imgEl.src = asideImg;

  if (startRes) {
    await setStartOrEnd("start", L.latLng(startRes.lat, startRes.lon), plan.startLocation, false, activePlanImage);
  }
  if (endRes) {
    await setStartOrEnd("end", L.latLng(endRes.lat, endRes.lon), plan.endLocation, false, activePlanEndImage || activePlanImage);
  }

  if (startRes && !endRes) {
    routePickerMap.setView([startRes.lat, startRes.lon], 9);
  } else if (!startRes && endRes) {
    routePickerMap.setView([endRes.lat, endRes.lon], 9);
  } else if (startRes && endRes) {
    const group = L.featureGroup([startMarker, endMarker]);
    routePickerMap.fitBounds(group.getBounds().pad(0.45));
  } else {
    previewEl.innerHTML = `<p class="field-hint">Couldn't auto-locate those places — click the map or press Enter in Start/End search.</p>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (!isLoggedIn()) {
    document.getElementById("guard").style.display = "block";
    document.getElementById("form-wrap").style.display = "none";
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const editId = params.get("edit");
  const planId = params.get("plan");
  // When opening a curated plan or editing an existing trip, show THAT place — NOT the user's current GPS dot!
  const shouldAutoLocateUser = !editId && !planId;

  initRoutePickerMap(shouldAutoLocateUser);
  initStopMap(shouldAutoLocateUser);
  initPlaceSearch();
  initLocationFieldAutocomplete("start-location", "start-location-list", "start");
  initLocationFieldAutocomplete("end-location", "end-location-list", "end");
  if (window.lucide) lucide.createIcons();

  if (editId) {
    prefillForEdit(editId);
  } else if (planId && window.WAYPOINT_CATALOG) {
    const plan = window.WAYPOINT_CATALOG.find((p) => String(p.id) === String(planId));
    if (plan) {
      activePlanImage = plan.image || null;
      activePlanEndImage = null;
      activePlanTitle = plan.title || null;
      // Swap the full-page background uniquely if cached; loadCuratedPlanOnMap upgrades with real Start/End/Landmark photos
      const backdrop = document.querySelector(".page-backdrop");
      if (backdrop && plan.image) {
        backdrop.style.backgroundImage =
          `linear-gradient(180deg, rgba(8, 13, 17, 0.72) 0%, rgba(8, 13, 17, 0.86) 45%, rgba(8, 13, 17, 0.96) 100%), url('${plan.image}')`;
      }
      document.getElementById("title").value = plan.title;
      document.getElementById("description").value = plan.description;
      document.getElementById("start-location").value = plan.startLocation;
      document.getElementById("end-location").value = plan.endLocation;
      document.getElementById("duration-days").value = plan.durationDays;
      document.getElementById("total-distance").value = plan.totalDistanceKm;
      document.getElementById("tags").value = [plan.category, plan.region.toLowerCase()].join(", ");
      const imgEl = document.getElementById("aside-photo-img");
      const quoteEl = document.getElementById("aside-quote");
      const citeEl = document.getElementById("aside-cite");
      if (imgEl && plan.image) imgEl.src = plan.image;
      if (quoteEl) quoteEl.textContent = `“${plan.description}”`;
      if (citeEl) citeEl.textContent = `${plan.region} · Best season: ${plan.season}${plan.filmRef ? " · " + plan.filmRef : ""}`;
      updateClearButtons();
      loadCuratedPlanOnMap(plan);
    }
  }

  document.getElementById("mode-start-btn").addEventListener("click", () => setPickerMode("start"));
  document.getElementById("mode-end-btn").addEventListener("click", () => setPickerMode("end"));
  document.getElementById("clear-start-btn").addEventListener("click", () => clearStartOrEnd("start"));
  document.getElementById("clear-end-btn").addEventListener("click", () => clearStartOrEnd("end"));
  document.getElementById("start-location").addEventListener("input", updateClearButtons);
  document.getElementById("end-location").addEventListener("input", updateClearButtons);
  document.getElementById("trip-form").addEventListener("submit", handleStep1Submit);
  document.getElementById("add-stop-btn").addEventListener("click", handleAddStop);
  document.getElementById("back-btn").addEventListener("click", () => showStep(1));

  // Step 1 floating GPS button -> jumps to blue dot and fills active pin (Start/End)
  document.getElementById("step1-locate-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const here = await centerMapOnUser(routePickerMap, 15, true);
    btn.disabled = false;
    if (!here) {
      alert("Could not get your location. Please allow location permission in your browser.");
      return;
    }
    await setStartOrEnd(pickerMode, here, null, false);
    if (pickerMode === "start" && !endPoint) setPickerMode("end");
  });

  // Step 2 floating GPS button -> jumps to blue dot and drops draggable stop pin
  document.getElementById("locate-me-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const here = await centerMapOnUser(stopMap, 15, false);
    btn.disabled = false;
    if (!here) {
      alert("Could not get your location. Please allow location permission in your browser.");
      return;
    }
    placePendingMarker(here);
    const label = await reverseGeocode(here.lat, here.lng);
    const nameInput = document.getElementById("stop-name");
    if (!nameInput.value.trim()) nameInput.value = label.split(",")[0];
    document.getElementById("place-search").value = label;
  });
});
