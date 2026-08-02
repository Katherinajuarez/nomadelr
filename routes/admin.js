/**
 * routes/admin.js — rutas del administrador de la plataforma.
 */
const express = require("express");
const router = express.Router();
const c = require("../controllers/adminController");

// Raiz: redirige al panel si hay sesion, o al login si no
router.get("/", (req, res) => {
  if (req.session.user && req.session.user.role === "admin") {
    return res.redirect("/admin/panel");
  }
  return res.redirect("/admin/login");
});

// Auth
router.get("/login", c.loginForm);
router.post("/login", c.login);
router.get("/salir", c.logout);

// Panel protegido
router.get("/panel", c.requireAdmin, c.dashboard);

// Validacion de nuevos trucks
router.post("/truck/:id/aprobar", c.requireAdmin, c.approve);
router.post("/truck/:id/rechazar", c.requireAdmin, c.reject);

// Cuentas / suscripciones
router.post("/truck/:id/suspender", c.requireAdmin, c.suspend);
router.post("/truck/:id/reactivar", c.requireAdmin, c.reactivate);
router.post("/truck/:id/suscripcion", c.requireAdmin, c.toggleSubscription);

// Moderacion
router.post("/reporte/:id/resolver", c.requireAdmin, c.resolveReport);
router.post("/reporte/:id/suspender/:truckId", c.requireAdmin, c.suspendFromReport);

module.exports = router;
