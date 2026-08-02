/* =========================================================
   NOMADE - JS de cliente
   - Mapa Leaflet + OpenStreetMap
   - Marcadores dinamicos + clustering (leaflet.markercluster)
   - Rutas (leaflet-routing-machine)
   - Filtro de categorias en tiempo real (comprador)
   ========================================================= */

// Icono personalizado del food truck (usa el logo de la marca)
function nomadeIcon() {
  return L.divIcon({
    className: "nomade-marker",
    html:
      '<div style="width:38px;height:38px;border-radius:50%;background:#C40C0C;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,.35);border:3px solid #FFFDF0;">' +
      '<i class="fa-solid fa-truck" style="color:#FFFDF0;font-size:15px;"></i></div>',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
  });
}

/**
 * Inicializa un mapa con marcadores agrupados (clustering).
 * @param {string} elId - id del contenedor
 * @param {Array} trucks - [{id,name,lat,lng,address,category_name,is_open}]
 * @param {boolean} cluster - agrupar marcadores
 */
function initTrucksMap(elId, trucks, cluster) {
  var el = document.getElementById(elId);
  if (!el || typeof L === "undefined") return null;

  var center = trucks.length ? [trucks[0].lat, trucks[0].lng] : [-33.4489, -70.6693];
  var map = L.map(elId, { scrollWheelZoom: false }).setView(center, 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  var layer = cluster ? L.markerClusterGroup({ maxClusterRadius: 50 }) : L.layerGroup();
  var bounds = [];

  trucks.forEach(function (t) {
    if (t.lat == null || t.lng == null) return;
    var estado = Number(t.is_open) === 1
      ? '<span style="color:#16A34A;font-weight:700;">Abierto ahora</span>'
      : '<span style="color:#C40C0C;font-weight:700;">Cerrado</span>';
    var marker = L.marker([t.lat, t.lng], { icon: nomadeIcon() }).bindPopup(
      '<div style="min-width:170px;font-family:Poppins,sans-serif;">' +
        '<strong style="font-size:14px;">' + t.name + "</strong><br>" +
        '<span style="color:#8a807e;font-size:12px;">' + (t.category_name || "") + "</span><br>" +
        '<span style="font-size:12px;">' + (t.address || "") + "</span><br>" +
        estado +
        '<br><a href="/truck/' + t.id + '" style="display:inline-block;margin-top:8px;background:#C40C0C;color:#FFFDF0;padding:7px 12px;border-radius:10px;font-weight:700;font-size:12px;text-decoration:none;">Ver menu</a>' +
        "</div>"
    );
    layer.addLayer(marker);
    bounds.push([t.lat, t.lng]);
  });

  map.addLayer(layer);
  if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40] });
  setTimeout(function () { map.invalidateSize(); }, 200);
  return map;
}

/**
 * Dibuja una ruta desde la ubicacion del usuario (o punto por defecto)
 * hasta el food truck destino.
 */
function initRouteMap(elId, dest) {
  var el = document.getElementById(elId);
  if (!el || typeof L === "undefined") return;

  var map = L.map(elId, { scrollWheelZoom: false }).setView([dest.lat, dest.lng], 14);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  L.marker([dest.lat, dest.lng], { icon: nomadeIcon() })
    .addTo(map)
    .bindPopup("<strong>" + dest.name + "</strong>")
    .openPopup();

  function drawRoute(from) {
    if (typeof L.Routing === "undefined") return;
    L.Routing.control({
      waypoints: [L.latLng(from[0], from[1]), L.latLng(dest.lat, dest.lng)],
      lineOptions: { styles: [{ color: "#C40C0C", weight: 5, opacity: 0.85 }] },
      createMarker: function (i, wp) {
        if (i === 0) {
          return L.marker(wp.latLng, {
            icon: L.divIcon({
              className: "me-marker",
              html: '<div style="width:20px;height:20px;border-radius:50%;background:#16A34A;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);"></div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            }),
          });
        }
        return L.marker(wp.latLng, { icon: nomadeIcon() });
      },
      routeWhileDragging: false,
      addWaypoints: false,
      show: false,
    }).addTo(map);
  }

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var me = [pos.coords.latitude, pos.coords.longitude];
        L.marker(me).addTo(map);
        drawRoute(me);
      },
      function () {
        // Fallback: punto central de Santiago
        drawRoute([-33.44, -70.66]);
      },
      { timeout: 5000 }
    );
  } else {
    drawRoute([-33.44, -70.66]);
  }

  setTimeout(function () { map.invalidateSize(); }, 200);
}

/**
 * Mapa interactivo del vendedor para fijar la ubicacion de su food truck.
 * Al tocar el mapa, mueve el marcador y actualiza los inputs ocultos.
 */
function setupSellerMap() {
  var el = document.getElementById("seller-map");
  if (!el || typeof L === "undefined") return;

  var lat = parseFloat(el.getAttribute("data-lat")) || -33.4489;
  var lng = parseFloat(el.getAttribute("data-lng")) || -70.6693;

  var map = L.map("seller-map", { scrollWheelZoom: false }).setView([lat, lng], 14);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  var marker = L.marker([lat, lng], { icon: nomadeIcon(), draggable: true }).addTo(map);
  var inLat = document.getElementById("loc-lat");
  var inLng = document.getElementById("loc-lng");

  function set(latlng) {
    marker.setLatLng(latlng);
    if (inLat) inLat.value = latlng.lat.toFixed(6);
    if (inLng) inLng.value = latlng.lng.toFixed(6);
  }
  map.on("click", function (e) { set(e.latlng); });
  marker.on("dragend", function () { set(marker.getLatLng()); });

  setTimeout(function () { map.invalidateSize(); }, 200);
}

/* ---------- Filtro de categorias en tiempo real (Inicio comprador) ---------- */
function setupCategoryFilter() {
  var chips = document.querySelectorAll("[data-cat-chip]");
  var cards = document.querySelectorAll("[data-truck-cat]");
  if (!chips.length) return;

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      var cat = chip.getAttribute("data-cat-chip");
      cards.forEach(function (card) {
        var show = cat === "all" || card.getAttribute("data-truck-cat") === cat;
        card.style.display = show ? "" : "none";
      });
    });
  });
}

/* ---------- Busqueda de trucks en tiempo real (input) ---------- */
function setupTruckSearch() {
  var input = document.getElementById("truckSearch");
  var cards = document.querySelectorAll("[data-truck-name]");
  if (!input) return;
  input.addEventListener("input", function () {
    var q = input.value.toLowerCase().trim();
    cards.forEach(function (card) {
      var name = (card.getAttribute("data-truck-name") || "").toLowerCase();
      card.style.display = name.indexOf(q) >= 0 ? "" : "none";
    });
  });
}

/* ---------- Sidebar admin (mobile) ---------- */
function setupAdminSidebar() {
  var btn = document.getElementById("adminMenuBtn");
  var sidebar = document.getElementById("adminSidebar");
  var overlay = document.getElementById("sidebarOverlay");
  if (!btn) return;
  function toggle() {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  }
  btn.addEventListener("click", toggle);
  if (overlay) overlay.addEventListener("click", toggle);
}

/* ---------- Simulacion OCR de menu (vendedor) ---------- */
function setupOcrScan() {
  var fileInput = document.getElementById("ocrFile");
  var status = document.getElementById("ocrStatus");
  var result = document.getElementById("ocrResult");
  var hidden = document.getElementById("ocrData");
  if (!fileInput) return;

  // Platos simulados que "detecta" el OCR
  var detected = [
    { name: "Completo Italiano", description: "Vienesa, tomate, palta y mayo", price: 3200, category_id: 4, tags: "clasico" },
    { name: "Papas Fritas XL", description: "Porcion grande de papas crocantes", price: 2900, category_id: 4, tags: "economico" },
    { name: "Bebida en lata", description: "Linea de bebidas 350cc", price: 1500, category_id: 4, tags: "" },
  ];

  fileInput.addEventListener("change", function () {
    if (!fileInput.files.length) return;
    status.textContent = "Escaneando imagen del menu...";
    status.style.color = "#b48200";
    result.innerHTML = "";
    setTimeout(function () {
      status.textContent = "Se detectaron " + detected.length + " platos. Revisa y confirma.";
      status.style.color = "#16A34A";
      detected.forEach(function (d) {
        var div = document.createElement("div");
        div.className = "row-item";
        div.innerHTML =
          '<div class="ri-info"><strong>' + d.name + "</strong><p>" + d.description +
          " &middot; $" + d.price + '</p></div><span class="tag">OCR</span>';
        result.appendChild(div);
      });
      if (hidden) hidden.value = JSON.stringify(detected);
    }, 1400);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  setupCategoryFilter();
  setupTruckSearch();
  setupAdminSidebar();
  setupOcrScan();
  setupSellerMap();

  // Auto-init de mapas segun data embebida
  var mapData = document.getElementById("mapData");
  if (mapData) {
    var trucks = JSON.parse(mapData.getAttribute("data-trucks") || "[]");
    var cluster = mapData.getAttribute("data-cluster") === "true";
    initTrucksMap("map", trucks, cluster);
  }
  var routeData = document.getElementById("routeData");
  if (routeData) {
    initRouteMap("map", {
      name: routeData.getAttribute("data-name"),
      lat: parseFloat(routeData.getAttribute("data-lat")),
      lng: parseFloat(routeData.getAttribute("data-lng")),
    });
  }
});
