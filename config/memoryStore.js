/**
 * memoryStore.js
 * -------------------------------------------------------------
 * Almacen de datos en memoria que replica EXACTAMENTE los datos
 * de prueba de schema.sql. Se usa como fallback cuando MySQL no
 * esta disponible (por ejemplo en el preview de v0). En tu entorno
 * local con WampServer, el sistema usara MySQL automaticamente y
 * este archivo no interviene.
 * -------------------------------------------------------------
 */

// Hash bcrypt de "123456" para todos los usuarios de prueba.
// Se calcula al cargar el modulo para garantizar que siempre coincida.
const bcrypt = require("bcryptjs");
const PW = bcrypt.hashSync("123456", 10);

const store = {
  categories: [
    { id: 1, name: "Postres", icon: "fa-ice-cream" },
    { id: 2, name: "Arabe", icon: "fa-drumstick-bite" },
    { id: 3, name: "Pizza", icon: "fa-pizza-slice" },
    { id: 4, name: "Hamburguesas", icon: "fa-burger" },
    { id: 5, name: "Mexicano", icon: "fa-pepper-hot" },
    { id: 6, name: "Cafe", icon: "fa-mug-hot" },
    { id: 7, name: "Vegano", icon: "fa-leaf" },
  ],
  users: [
    { id: 1, name: "Admin Nomade", email: "admin@nomade.cl", password: PW, role: "admin" },
    { id: 2, name: "Carlos Perez", email: "carlos@truck.cl", password: PW, role: "seller" },
    { id: 3, name: "Fatima Haddad", email: "fatima@truck.cl", password: PW, role: "seller" },
    { id: 4, name: "Luigi Rossi", email: "luigi@truck.cl", password: PW, role: "seller" },
    { id: 5, name: "Ana Torres", email: "ana@truck.cl", password: PW, role: "seller" },
  ],
  trucks: [
    { id: 1, user_id: 2, name: "El Dulce Nomade", category_id: 1, description: "Postres artesanales y helados de autor.", image: "/assets/logo.png", lat: -29.4131, lng: -66.8558, address: "Plaza 25 de Mayo, La Rioja", is_open: 1, status: "approved", subscription: "active", rating: 4.8 },
    { id: 2, user_id: 3, name: "Sabor de Arabia", category_id: 2, description: "Shawarma, falafel y kebabs autenticos.", image: "/assets/logo.png", lat: -29.4105, lng: -66.857, address: "Av. San Nicolas de Bari, La Rioja", is_open: 1, status: "approved", subscription: "active", rating: 4.6 },
    { id: 3, user_id: 4, name: "Pizza Sobre Ruedas", category_id: 3, description: "Pizzas napolitanas a la lena, masa madre.", image: "/assets/logo.png", lat: -29.4238, lng: -66.849, address: "Parque Yacampis, La Rioja", is_open: 0, status: "approved", subscription: "active", rating: 4.7 },
    { id: 4, user_id: 5, name: "Green Wheels", category_id: 7, description: "Comida vegana fresca y bowls saludables.", image: "/assets/logo.png", lat: -29.398, lng: -66.845, address: "Parque de la Ciudad, La Rioja", is_open: 1, status: "pending", subscription: "pending", rating: 4.5 },
  ],
  dishes: [
    { id: 1, truck_id: 1, name: "Helado de Pistacho", description: "Cremoso helado artesanal de pistacho siciliano.", price: 3500, image: "/assets/logo.png", category_id: 1, tags: "dulce,frio,sin gluten", popular: 1 },
    { id: 2, truck_id: 1, name: "Brownie con Nutella", description: "Brownie tibio de chocolate con salsa de avellanas.", price: 4200, image: "/assets/logo.png", category_id: 1, tags: "dulce,caliente", popular: 1 },
    { id: 3, truck_id: 1, name: "Cheesecake Frutilla", description: "Cheesecake horneado con coulis de frutillas.", price: 4000, image: "/assets/logo.png", category_id: 1, tags: "dulce,sin gluten", popular: 0 },
    { id: 4, truck_id: 2, name: "Shawarma de Pollo", description: "Pollo marinado, salsa de ajo y vegetales frescos.", price: 5500, image: "/assets/logo.png", category_id: 2, tags: "picante,economico", popular: 1 },
    { id: 5, truck_id: 2, name: "Falafel Bowl", description: "Bolitas de garbanzo, hummus y tabule.", price: 5000, image: "/assets/logo.png", category_id: 2, tags: "vegano,sin gluten,economico", popular: 1 },
    { id: 6, truck_id: 2, name: "Kebab Mixto", description: "Cordero y pollo con especias arabes.", price: 6500, image: "/assets/logo.png", category_id: 2, tags: "picante", popular: 0 },
    { id: 7, truck_id: 3, name: "Pizza Margarita", description: "Tomate San Marzano, mozzarella y albahaca.", price: 7900, image: "/assets/logo.png", category_id: 3, tags: "clasica", popular: 1 },
    { id: 8, truck_id: 3, name: "Pizza Pepperoni", description: "Doble pepperoni y queso fundido.", price: 8900, image: "/assets/logo.png", category_id: 3, tags: "picante", popular: 1 },
    { id: 9, truck_id: 3, name: "Pizza Vegetariana", description: "Pimenton, champinon, cebolla y aceitunas.", price: 8500, image: "/assets/logo.png", category_id: 3, tags: "vegetariano", popular: 0 },
    { id: 10, truck_id: 4, name: "Buddha Bowl", description: "Quinoa, palta, garbanzos y vegetales asados.", price: 6900, image: "/assets/logo.png", category_id: 7, tags: "vegano,sin gluten,saludable", popular: 1 },
    { id: 11, truck_id: 4, name: "Burger Vegana", description: "Hamburguesa de lentejas con mayo vegana.", price: 6500, image: "/assets/logo.png", category_id: 7, tags: "vegano,economico", popular: 0 },
  ],
  location_history: [
    { id: 1, truck_id: 1, address: "Barrio Vargas, La Rioja", lat: -29.418, lng: -66.862, created_at: new Date() },
    { id: 2, truck_id: 1, address: "Plaza San Martin, La Rioja", lat: -29.416, lng: -66.86, created_at: new Date() },
    { id: 3, truck_id: 2, address: "Av. Rivadavia, La Rioja", lat: -29.409, lng: -66.8535, created_at: new Date() },
  ],
  orders: [
    { id: 1, truck_id: 1, customer_name: "Maria Gonzalez", pickup_time: "18:30", total: 7700, status: "confirmado", created_at: new Date() },
    { id: 2, truck_id: 2, customer_name: "Pedro Soto", pickup_time: "13:15", total: 10500, status: "retirado", created_at: new Date() },
  ],
  order_items: [
    { id: 1, order_id: 1, dish_id: 1, dish_name: "Helado de Pistacho", qty: 1, price: 3500 },
    { id: 2, order_id: 1, dish_id: 2, dish_name: "Brownie con Nutella", qty: 1, price: 4200 },
    { id: 3, order_id: 2, dish_id: 4, dish_name: "Shawarma de Pollo", qty: 1, price: 5500 },
    { id: 4, order_id: 2, dish_id: 5, dish_name: "Falafel Bowl", qty: 1, price: 5000 },
  ],
  reports: [
    { id: 1, truck_id: 3, reason: "Nombre reportado por posible contenido enganoso.", resolved: 0, created_at: new Date() },
  ],
};

// Contadores para autoincrement
const counters = {
  users: 5, trucks: 4, dishes: 11, orders: 2, order_items: 4,
  location_history: 3, reports: 1,
};

function nextId(table) {
  counters[table] = (counters[table] || 0) + 1;
  return counters[table];
}

module.exports = { store, nextId };
