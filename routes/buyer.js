const express = require("express");
const router = express.Router();
const c = require("../controllers/buyerController");

// Inicio / cerca de ti
router.get("/inicio", c.home);

// Mapa general (clustering)
router.get("/mapa", c.map);

// Detalle + menu del truck
router.get("/truck/:id", c.truck);

// Ruta hacia el truck
router.get("/ruta/:id", c.route);

// Buscador inteligente de antojos
router.get("/antojos", c.antojos);

// Carrito take away
router.post("/carrito/agregar", c.addToCart);
router.get("/carrito", c.cart);
router.post("/carrito/actualizar", c.updateCart);
router.post("/carrito/checkout", c.checkout);
router.get("/pedido/:id", c.orderConfirm);

module.exports = router;
