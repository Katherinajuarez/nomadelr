/**
 * controllers/sellerController.js
 * Modulo del Vendedor (dueno de food truck):
 * registro/login, panel, CRUD de menu, toggle abierto/cerrado,
 * actualizacion de ubicacion e INNOVACION de escaneo de menu (OCR).
 */
const { repo } = require("../config/db");
const bcrypt = require("bcryptjs");

// ---- Middleware de proteccion ----
function requireSeller(req, res, next) {
  if (req.session.user && req.session.user.role === "seller") return next();
  req.flash("error", "Inicia sesion como vendedor para continuar.");
  return res.redirect("/vendedor/login");
}

// ---- Autenticacion ----
function loginForm(req, res) {
  res.render("seller/login", { title: "Vendedor - Ingresar" });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await repo.getUserByEmail(email);
  if (!user || user.role !== "seller") {
    req.flash("error", "Correo no registrado como vendedor.");
    return res.redirect("/vendedor/login");
  }
  const ok = user.password.startsWith("$2")
    ? await bcrypt.compare(password, user.password)
    : password === user.password;
  if (!ok) {
    req.flash("error", "Contrasena incorrecta.");
    return res.redirect("/vendedor/login");
  }
  const truck = await repo.getTruckByUserId(user.id);
  if (truck && truck.status === "pending") {
    req.flash("error", "Tu cuenta esta pendiente de validacion por el administrador.");
    return res.redirect("/vendedor/login");
  }
  if (truck && truck.status === "suspended") {
    req.flash("error", "Tu food truck fue suspendido. Contacta al administrador.");
    return res.redirect("/vendedor/login");
  }
  req.session.user = {
    id: user.id,
    name: user.name,
    truckId: truck ? truck.id : null,
    role: "seller",
  };
  req.flash("success", `Bienvenido, ${user.name}.`);
  req.session.save(() => res.redirect("/vendedor/panel"));
}

async function registerForm(req, res) {
  const categories = await repo.getCategories();
  res.render("seller/register", { title: "Vendedor - Registro", categories });
}

async function register(req, res) {
  const { owner_name, email, password, truck_name, category_id, description } = req.body;
  const existing = await repo.getUserByEmail(email);
  if (existing) {
    req.flash("error", "Ese correo ya esta registrado.");
    return res.redirect("/vendedor/registro");
  }
  const hash = await bcrypt.hash(password, 10);
  const userId = await repo.createUser({ name: owner_name, email, password: hash, role: "seller" });
  await repo.createTruck({
    user_id: userId,
    name: truck_name,
    category_id: Number(category_id),
    description,
  });
  req.flash("success", "Registro enviado. Un administrador validara tu food truck antes de activarlo.");
  res.redirect("/vendedor/login");
}

function logout(req, res) {
  req.session.user = null;
  res.redirect("/vendedor/login");
}

// ---- Panel ----
async function dashboard(req, res) {
  const truck = await repo.getTruckById(req.session.user.truckId);
  if (!truck) {
    req.flash("error", "No se encontro tu food truck.");
    return res.redirect("/vendedor/login");
  }
  const dishes = await repo.getDishes({ truckId: truck.id });
  const orders = await repo.getOrdersByTruck(truck.id);
  const history = await repo.getLocationHistory(truck.id);
  const categories = await repo.getCategories();
  const stats = {
    dishes: dishes.length,
    orders: orders.length,
    revenue: orders.reduce((s, o) => s + Number(o.total || 0), 0).toFixed(2),
    rating: truck.rating,
  };
  res.render("seller/dashboard", {
    title: "Panel del Vendedor",
    truck,
    dishes,
    orders,
    history,
    categories,
    stats,
  });
}

// ---- Toggle abierto/cerrado ----
async function toggleOpen(req, res) {
  const truck = await repo.getTruckById(req.session.user.truckId);
  await repo.updateTruck(truck.id, { is_open: truck.is_open ? 0 : 1 });
  req.flash(
    "success",
    truck.is_open ? "Tu food truck ahora aparece como CERRADO." : "Tu food truck ahora aparece como ABIERTO."
  );
  res.redirect("/vendedor/panel");
}

// ---- Actualizar ubicacion (con historial) ----
async function updateLocation(req, res) {
  const { lat, lng, address } = req.body;
  const truckId = req.session.user.truckId;
  await repo.updateTruck(truckId, {
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    address,
  });
  await repo.addLocationHistory({ truck_id: truckId, address, lat: parseFloat(lat), lng: parseFloat(lng) });
  req.flash("success", "Ubicacion actualizada. Tus clientes ya pueden verte en el mapa.");
  res.redirect("/vendedor/panel");
}

// ---- CRUD de platillos ----
async function dishForm(req, res) {
  let dish = null;
  if (req.params.id) dish = await repo.getDishById(req.params.id);
  const prefill = req.session.scanPrefill || null;
  req.session.scanPrefill = null;
  res.render("seller/dish-form", {
    title: dish ? "Editar platillo" : "Nuevo platillo",
    dish,
    prefill,
  });
}

async function createDish(req, res) {
  const { name, price, description, tags, popular } = req.body;
  await repo.createDish({
    truck_id: req.session.user.truckId,
    name,
    price: parseFloat(price),
    description,
    tags: tags || "",
    popular: popular ? 1 : 0,
  });
  req.flash("success", "Platillo agregado al menu.");
  res.redirect("/vendedor/panel");
}

async function updateDish(req, res) {
  const { name, price, description, tags, popular } = req.body;
  await repo.updateDish(req.params.id, {
    name,
    price: parseFloat(price),
    description,
    tags: tags || "",
    popular: popular ? 1 : 0,
  });
  req.flash("success", "Platillo actualizado.");
  res.redirect("/vendedor/panel");
}

async function deleteDish(req, res) {
  await repo.deleteDish(req.params.id);
  req.flash("success", "Platillo eliminado.");
  res.redirect("/vendedor/panel");
}

// ---- INNOVACION: Escaneo de menu (OCR simulado) ----
function scanForm(req, res) {
  res.render("seller/scan", { title: "Escanear menu (OCR)" });
}

async function scanProcess(req, res) {
  // Simulacion de OCR: el texto detectado se parsea a platillos.
  // En produccion se conectaria a Tesseract.js / Google Vision.
  const raw = (req.body.menu_text || "").trim();
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const dishes = [];
  for (const line of lines) {
    const priceMatch = line.match(/\$?\s*([0-9]+(?:[.,][0-9]{1,2})?)/);
    const price = priceMatch ? parseFloat(priceMatch[1].replace(",", ".")) : 0;
    let name = line.replace(/\$?\s*[0-9]+(?:[.,][0-9]{1,2})?.*/, "").trim();
    let description = "";
    if (name.includes(" - ")) {
      const parts = name.split(" - ");
      name = parts[0].trim();
      description = parts.slice(1).join(" - ").trim();
    }
    if (name) dishes.push({ name, price, description });
  }
  for (const d of dishes) {
    await repo.createDish({
      truck_id: req.session.user.truckId,
      name: d.name,
      price: d.price,
      description: d.description,
      tags: "escaneado",
      popular: 0,
    });
  }
  req.flash("success", `Se detectaron y agregaron ${dishes.length} platillo(s) desde el menu escaneado.`);
  res.redirect("/vendedor/panel");
}

module.exports = {
  requireSeller,
  loginForm,
  login,
  registerForm,
  register,
  logout,
  dashboard,
  toggleOpen,
  updateLocation,
  dishForm,
  createDish,
  updateDish,
  deleteDish,
  scanForm,
  scanProcess,
};
