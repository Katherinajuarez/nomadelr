/**
 * controllers/buyerController.js
 * Vista Comprador (mobile): inicio, categorias, mapa, menu,
 * populares, carrito take away y buscador inteligente de antojos.
 */
const { repo } = require("../config/db");

// Distancia aproximada en KM (Haversine) desde un punto de referencia
function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Punto de referencia del comprador (centro de La Rioja, Argentina, demo)
const REF = { lat: -29.4131, lng: -66.8558 };

function withDistance(trucks) {
  return trucks.map((t) => ({
    ...t,
    distance: distanceKm(REF.lat, REF.lng, Number(t.lat), Number(t.lng)).toFixed(1),
  }));
}

module.exports = {
  // Inicio / Cerca de ti
  async home(req, res) {
    const categories = await repo.getCategories();
    const trucks = withDistance(await repo.getTrucks({ approvedOnly: true }));
    const popular = await repo.getDishes({ popularOnly: true });
    // Adjuntar nombre del truck a cada plato popular
    const allTrucks = await repo.getTrucks({ approvedOnly: true });
    const popularWithTruck = popular
      .filter((d) => allTrucks.some((t) => t.id === d.truck_id))
      .map((d) => {
        const t = allTrucks.find((x) => x.id === d.truck_id);
        return { ...d, truck_name: t ? t.name : "" };
      })
      .slice(0, 8);

    res.render("buyer/home", {
      title: "Inicio",
      categories,
      trucks,
      popular: popularWithTruck,
    });
  },

  // Mapa general con clustering
  async map(req, res) {
    const trucks = withDistance(await repo.getTrucks({ approvedOnly: true }));
    res.render("buyer/map", {
      title: "Mapa",
      trucks,
    });
  },

  // Detalle + menu del food truck
  async truck(req, res) {
    const truck = await repo.getTruckById(req.params.id);
    if (!truck || truck.status !== "approved") {
      req.flash("error", "Food truck no disponible.");
      return res.redirect("/inicio");
    }
    const dishes = await repo.getDishes({ truckId: truck.id });
    const [t] = withDistance([truck]);
    res.render("buyer/truck", {
      title: truck.name,
      truck: t,
      dishes,
    });
  },

  // Ruta hacia el truck
  async route(req, res) {
    const truck = await repo.getTruckById(req.params.id);
    if (!truck) {
      req.flash("error", "Food truck no disponible.");
      return res.redirect("/mapa");
    }
    res.render("buyer/route", { title: "Ruta a " + truck.name, truck });
  },

  // Buscador inteligente de antojos
  async antojos(req, res) {
    const q = req.query.q || "";
    const suggestions = ["sin gluten", "picante", "economico", "vegano", "dulce", "saludable"];
    let results = [];
    if (q) results = await repo.searchDishes(q);
    res.render("buyer/antojos", {
      title: "Antojos",
      q,
      suggestions,
      results,
    });
  },

  // ---------- Carrito Take Away ----------
  async addToCart(req, res) {
    const dish = await repo.getDishById(req.body.dish_id);
    if (!dish) {
      req.flash("error", "Plato no encontrado.");
      return res.redirect("back");
    }
    if (!req.session.cart) req.session.cart = [];
    // Un pedido pertenece a un solo truck: si cambia de truck, reiniciar
    if (req.session.cart.length && req.session.cart[0].truck_id !== dish.truck_id) {
      req.session.cart = [];
    }
    const existing = req.session.cart.find((i) => i.dish_id === dish.id);
    if (existing) {
      existing.qty += 1;
    } else {
      req.session.cart.push({
        dish_id: dish.id,
        truck_id: dish.truck_id,
        name: dish.name,
        price: Number(dish.price),
        image: dish.image,
        qty: 1,
      });
    }
    req.flash("success", dish.name + " agregado al pedido.");
    res.redirect("/truck/" + dish.truck_id);
  },

  async cart(req, res) {
    const cart = req.session.cart || [];
    let truck = null;
    if (cart.length) truck = await repo.getTruckById(cart[0].truck_id);
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

    // Pedidos ya realizados (guardados en la sesion)
    const ids = req.session.myOrders || [];
    const myOrders = [];
    for (const id of ids) {
      const order = await repo.getOrderById(id);
      if (!order) continue;
      const t = await repo.getTruckById(order.truck_id);
      myOrders.push({ ...order, truck_name: t ? t.name : "Food truck" });
    }

    res.render("buyer/cart", { title: "Mi Pedido", cart, truck, total, myOrders });
  },

  async updateCart(req, res) {
    const { dish_id, action } = req.body;
    const cart = req.session.cart || [];
    const item = cart.find((i) => i.dish_id === Number(dish_id));
    if (item) {
      if (action === "inc") item.qty += 1;
      if (action === "dec") item.qty -= 1;
      if (item.qty <= 0 || action === "remove") {
        req.session.cart = cart.filter((i) => i.dish_id !== Number(dish_id));
      }
    }
    res.redirect("/carrito");
  },

  // Generar pedido preliminar (Innovacion 1)
  async checkout(req, res) {
    const cart = req.session.cart || [];
    if (!cart.length) {
      req.flash("error", "Tu pedido esta vacio.");
      return res.redirect("/carrito");
    }
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const orderId = await repo.createOrder(
      {
        truck_id: cart[0].truck_id,
        customer_name: req.body.customer_name || "Cliente",
        pickup_time: req.body.pickup_time || "",
        total,
      },
      cart.map((i) => ({ dish_id: i.dish_id, dish_name: i.name, qty: i.qty, price: i.price }))
    );
    // Guardar el pedido realizado en la sesion (comprador sin login)
    if (!req.session.myOrders) req.session.myOrders = [];
    req.session.myOrders.unshift(orderId);
    req.session.cart = [];
    res.redirect("/pedido/" + orderId);
  },

  async orderConfirm(req, res) {
    const order = await repo.getOrderById(req.params.id);
    if (!order) {
      req.flash("error", "Pedido no encontrado.");
      return res.redirect("/inicio");
    }
    const truck = await repo.getTruckById(order.truck_id);
    res.render("buyer/order", { title: "Pedido confirmado", order, truck });
  },
};
