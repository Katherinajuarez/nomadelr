/**
 * server.js - Punto de entrada de Nomade Food Trucks
 * Node.js + Express + EJS + MySQL (WampServer)
 */
require("dotenv").config();
const path = require("path");
const express = require("express");
const session = require("express-session");
const flash = require("connect-flash");
const methodOverride = require("method-override");
const expressLayouts = require("express-ejs-layouts");

const db = require("./config/db");

const buyerRoutes = require("./routes/buyer");
const sellerRoutes = require("./routes/seller");
const adminRoutes = require("./routes/admin");

const app = express();
// En WampServer local usa PORT (o 3000). En el preview de v0 usa DEV_PORT.
const PORT = process.env.PORT || process.env.DEV_PORT || 3000;

// ---- Vistas ----
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);
app.set("layout", "layout");

// ---- Middleware ----
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

app.set("trust proxy", 1);
app.use(
  session({
    secret: process.env.SESSION_SECRET || "nomade_secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8, // 8 horas
    },
  })
);
app.use(flash());

// Variables globales para todas las vistas
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.cart = req.session.cart || [];
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentPath = req.path;

  // Helpers de badges para las vistas del admin
  res.locals.statusBadge = (s) => {
    const map = {
      approved: '<span class="badge badge-active">Aprobado</span>',
      pending: '<span class="badge badge-pending">Pendiente</span>',
      suspended: '<span class="badge badge-closed">Suspendido</span>',
      rejected: '<span class="badge badge-inactive">Rechazado</span>',
    };
    return map[s] || `<span class="badge badge-inactive">${s}</span>`;
  };
  res.locals.subBadge = (s) =>
    s === "active"
      ? '<span class="badge badge-active">Activa</span>'
      : s === "pending"
      ? '<span class="badge badge-pending">Pendiente</span>'
      : '<span class="badge badge-inactive">Inactiva</span>';

  next();
});

// ---- Rutas ----
app.get("/", (req, res) => res.redirect("/inicio"));
app.use("/", buyerRoutes);
app.use("/vendedor", sellerRoutes);
app.use("/admin", adminRoutes);

// 404
app.use((req, res) => {
  res.status(404).render("error", {
    title: "No encontrado",
    layout: "layout",
    message: "La pagina que buscas no existe.",
  });
});

// ---- Arranque ----
db.init().then(() => {
  app.listen(PORT, () => {
    console.log(`[Nomade] Servidor corriendo en http://localhost:${PORT}`);
  });
});
