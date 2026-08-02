/**
 * controllers/adminController.js
 * Modulo del Administrador de la plataforma:
 * - login/logout de admin
 * - dashboard con metricas globales
 * - gestion de cuentas y suscripciones (activar / suspender)
 * - validacion de nuevos food trucks (aprobar / rechazar)
 * - moderacion de contenido reportado
 */
const { repo } = require("../config/db");
const bcrypt = require("bcryptjs");

function requireAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === "admin") return next();
  req.flash("error", "Acceso solo para administradores.");
  return res.redirect("/admin/login");
}

function loginForm(req, res) {
  res.render("admin/login", { title: "Admin - Ingresar", layout: "layout" });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await repo.getUserByEmail(email);
  if (!user || user.role !== "admin") {
    req.flash("error", "Credenciales de administrador invalidas.");
    return res.redirect("/admin/login");
  }
  const ok = user.password.startsWith("$2")
    ? await bcrypt.compare(password, user.password)
    : password === user.password;
  if (!ok) {
    req.flash("error", "Contrasena incorrecta.");
    return res.redirect("/admin/login");
  }
  req.session.user = { id: user.id, name: user.name, role: "admin" };
  req.session.save(() => res.redirect("/admin/panel"));
}

function logout(req, res) {
  req.session.destroy(() => res.redirect("/admin/login"));
}

async function dashboard(req, res) {
  const trucks = await repo.getTrucks();
  const reports = await repo.getReports();

  const metrics = {
    total: trucks.length,
    approved: trucks.filter((t) => t.status === "approved").length,
    pending: trucks.filter((t) => t.status === "pending").length,
    suspended: trucks.filter((t) => t.status === "suspended").length,
    activeSubs: trucks.filter((t) => t.subscription === "active").length,
    openReports: reports.filter((r) => !r.resolved).length,
  };

  const pending = trucks.filter((t) => t.status === "pending");

  res.render("admin/dashboard", {
    title: "Admin - Panel",
    layout: "layout",
    admin: req.session.user,
    trucks,
    pending,
    reports,
    metrics,
    section: req.query.section || "resumen",
  });
}

// ---- Validacion de trucks ----
async function approve(req, res) {
  await repo.setStatus(req.params.id, "approved");
  await repo.setSubscription(req.params.id, "active");
  req.flash("success", "Food truck aprobado y activado.");
  res.redirect("/admin/panel?section=validacion");
}

async function reject(req, res) {
  await repo.setStatus(req.params.id, "rejected");
  req.flash("success", "Food truck rechazado.");
  res.redirect("/admin/panel?section=validacion");
}

// ---- Cuentas / suscripciones ----
async function suspend(req, res) {
  await repo.setStatus(req.params.id, "suspended");
  await repo.setSubscription(req.params.id, "inactive");
  req.flash("success", "Cuenta suspendida.");
  res.redirect("/admin/panel?section=cuentas");
}

async function reactivate(req, res) {
  await repo.setStatus(req.params.id, "approved");
  await repo.setSubscription(req.params.id, "active");
  req.flash("success", "Cuenta reactivada.");
  res.redirect("/admin/panel?section=cuentas");
}

async function toggleSubscription(req, res) {
  const truck = await repo.getTruckById(req.params.id);
  const value = truck && truck.subscription === "active" ? "inactive" : "active";
  await repo.setSubscription(req.params.id, value);
  req.flash("success", `Suscripcion ${value === "active" ? "activada" : "desactivada"}.`);
  res.redirect("/admin/panel?section=cuentas");
}

// ---- Moderacion ----
async function resolveReport(req, res) {
  await repo.resolveReport(req.params.id);
  req.flash("success", "Reporte resuelto.");
  res.redirect("/admin/panel?section=moderacion");
}

async function suspendFromReport(req, res) {
  await repo.setStatus(req.params.truckId, "suspended");
  await repo.setSubscription(req.params.truckId, "inactive");
  await repo.resolveReport(req.params.id);
  req.flash("success", "Food truck suspendido y reporte resuelto.");
  res.redirect("/admin/panel?section=moderacion");
}

module.exports = {
  requireAdmin,
  loginForm,
  login,
  logout,
  dashboard,
  approve,
  reject,
  suspend,
  reactivate,
  toggleSubscription,
  resolveReport,
  suspendFromReport,
};
