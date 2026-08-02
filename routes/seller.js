/**
 * routes/seller.js - Rutas del modulo Vendedor (prefijo /vendedor)
 */
const express = require("express");
const router = express.Router();
const c = require("../controllers/sellerController");

// Raiz: redirige al panel si hay sesion, o al login si no
router.get("/", (req, res) => {
  if (req.session.user && req.session.user.role === "seller") {
    return res.redirect("/vendedor/panel");
  }
  return res.redirect("/vendedor/login");
});

// Auth publica
router.get("/login", c.loginForm);
router.post("/login", c.login);
router.get("/registro", c.registerForm);
router.post("/registro", c.register);
router.get("/salir", c.logout);

// Protegidas
router.get("/panel", c.requireSeller, c.dashboard);
router.post("/estado", c.requireSeller, c.toggleOpen);
router.post("/ubicacion", c.requireSeller, c.updateLocation);

// CRUD menu
router.get("/platillo/nuevo", c.requireSeller, c.dishForm);
router.post("/platillo/nuevo", c.requireSeller, c.createDish);
router.get("/platillo/:id/editar", c.requireSeller, c.dishForm);
router.put("/platillo/:id", c.requireSeller, c.updateDish);
router.delete("/platillo/:id", c.requireSeller, c.deleteDish);

// Innovacion OCR
router.get("/escanear", c.requireSeller, c.scanForm);
router.post("/escanear", c.requireSeller, c.scanProcess);

module.exports = router;
