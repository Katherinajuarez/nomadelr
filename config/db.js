/**
 * config/db.js
 * -------------------------------------------------------------
 * Capa de acceso a datos de Nomade.
 *
 * Intenta conectarse a MySQL (WampServer / phpMyAdmin). Si la
 * conexion falla (por ejemplo en un entorno sin MySQL como el
 * preview), cae automaticamente a un almacen en memoria con los
 * MISMOS datos de prueba de schema.sql.
 *
 * Los controllers SOLO usan las funciones de repositorio expuestas
 * al final del archivo, por lo que el codigo de la app funciona
 * igual con MySQL o con memoria.
 * -------------------------------------------------------------
 */

require("dotenv").config();
const mysql = require("mysql2/promise");
const { store, nextId } = require("./memoryStore");

let pool = null;
let usingMysql = false;

/**
 * Inicializa la conexion. Se llama una vez al arrancar el servidor.
 */
async function init() {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "nomade",
      port: process.env.DB_PORT || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 3000,
    });
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    usingMysql = true;
    console.log("[Nomade] Conectado a MySQL (" + process.env.DB_NAME + ")");
  } catch (err) {
    usingMysql = false;
    pool = null;
    console.log(
      "[Nomade] MySQL no disponible -> usando almacen en memoria (datos de prueba). " +
        "Para usar tu base real, ejecuta schema.sql en WampServer/phpMyAdmin y ajusta .env."
    );
  }
}

function isMysql() {
  return usingMysql;
}

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

// =============================================================
//  Helpers memoria
// =============================================================
function m() {
  return store;
}
function findCategory(id) {
  return m().categories.find((c) => c.id === Number(id)) || null;
}
function decorateTruck(t) {
  const cat = findCategory(t.category_id);
  return { ...t, category_name: cat ? cat.name : "General", category_icon: cat ? cat.icon : "fa-utensils" };
}

// =============================================================
//  REPOSITORIO
//  Cada funcion tiene rama MySQL y rama memoria.
// =============================================================

const repo = {
  // ---------- Categorias ----------
  async getCategories() {
    if (usingMysql) return query("SELECT * FROM categories ORDER BY id");
    return m().categories.slice();
  },

  // ---------- Trucks ----------
  async getTrucks({ approvedOnly = false, categoryId = null } = {}) {
    if (usingMysql) {
      let sql =
        "SELECT t.*, c.name AS category_name, c.icon AS category_icon FROM trucks t LEFT JOIN categories c ON t.category_id = c.id WHERE 1=1";
      const p = [];
      if (approvedOnly) sql += " AND t.status = 'approved'";
      if (categoryId) {
        sql += " AND t.category_id = ?";
        p.push(categoryId);
      }
      sql += " ORDER BY t.is_open DESC, t.rating DESC";
      return query(sql, p);
    }
    let list = m().trucks.map(decorateTruck);
    if (approvedOnly) list = list.filter((t) => t.status === "approved");
    if (categoryId) list = list.filter((t) => t.category_id === Number(categoryId));
    return list.sort((a, b) => b.is_open - a.is_open || b.rating - a.rating);
  },

  async getTruckById(id) {
    if (usingMysql) {
      const rows = await query(
        "SELECT t.*, c.name AS category_name, c.icon AS category_icon FROM trucks t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?",
        [id]
      );
      return rows[0] || null;
    }
    const t = m().trucks.find((x) => x.id === Number(id));
    return t ? decorateTruck(t) : null;
  },

  async getTruckByUserId(userId) {
    if (usingMysql) {
      const rows = await query("SELECT * FROM trucks WHERE user_id = ? LIMIT 1", [userId]);
      return rows[0] || null;
    }
    return m().trucks.find((t) => t.user_id === Number(userId)) || null;
  },

  async createTruck(data) {
    if (usingMysql) {
      const r = await query(
        "INSERT INTO trucks (user_id, name, category_id, description, image, lat, lng, address, is_open, status, subscription) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [data.user_id, data.name, data.category_id, data.description, data.image || "/assets/logo.png", data.lat || -33.4489, data.lng || -70.6693, data.address || "", 0, "pending", "pending"]
      );
      return r.insertId;
    }
    const id = nextId("trucks");
    m().trucks.push({ id, is_open: 0, status: "pending", subscription: "pending", rating: 4.5, image: "/assets/logo.png", lat: -33.4489, lng: -70.6693, ...data });
    return id;
  },

  async updateTruck(id, fields) {
    if (usingMysql) {
      const keys = Object.keys(fields);
      if (!keys.length) return;
      const setSql = keys.map((k) => `${k} = ?`).join(", ");
      await query(`UPDATE trucks SET ${setSql} WHERE id = ?`, [...keys.map((k) => fields[k]), id]);
      return;
    }
    const t = m().trucks.find((x) => x.id === Number(id));
    if (t) Object.assign(t, fields);
  },

  // ---------- Dishes ----------
  async getDishes({ truckId = null, popularOnly = false } = {}) {
    if (usingMysql) {
      let sql = "SELECT * FROM dishes WHERE 1=1";
      const p = [];
      if (truckId) {
        sql += " AND truck_id = ?";
        p.push(truckId);
      }
      if (popularOnly) sql += " AND popular = 1";
      return query(sql, p);
    }
    let list = m().dishes.slice();
    if (truckId) list = list.filter((d) => d.truck_id === Number(truckId));
    if (popularOnly) list = list.filter((d) => d.popular === 1);
    return list;
  },

  async getDishById(id) {
    if (usingMysql) {
      const rows = await query("SELECT * FROM dishes WHERE id = ?", [id]);
      return rows[0] || null;
    }
    return m().dishes.find((d) => d.id === Number(id)) || null;
  },

  async createDish(data) {
    if (usingMysql) {
      const r = await query(
        "INSERT INTO dishes (truck_id, name, description, price, image, category_id, tags, popular) VALUES (?,?,?,?,?,?,?,?)",
        [data.truck_id, data.name, data.description, data.price, data.image || "/assets/logo.png", data.category_id || null, data.tags || "", data.popular ? 1 : 0]
      );
      return r.insertId;
    }
    const id = nextId("dishes");
    m().dishes.push({ id, image: "/assets/logo.png", tags: "", popular: 0, ...data });
    return id;
  },

  async updateDish(id, fields) {
    if (usingMysql) {
      const keys = Object.keys(fields);
      if (!keys.length) return;
      const setSql = keys.map((k) => `${k} = ?`).join(", ");
      await query(`UPDATE dishes SET ${setSql} WHERE id = ?`, [...keys.map((k) => fields[k]), id]);
      return;
    }
    const d = m().dishes.find((x) => x.id === Number(id));
    if (d) Object.assign(d, fields);
  },

  async deleteDish(id) {
    if (usingMysql) {
      await query("DELETE FROM dishes WHERE id = ?", [id]);
      return;
    }
    const idx = m().dishes.findIndex((x) => x.id === Number(id));
    if (idx >= 0) m().dishes.splice(idx, 1);
  },

  // ---------- Buscador inteligente de antojos ----------
  async searchDishes(keyword) {
    const kw = (keyword || "").toLowerCase().trim();
    if (!kw) return [];
    if (usingMysql) {
      const like = `%${kw}%`;
      return query(
        `SELECT d.*, t.name AS truck_name FROM dishes d JOIN trucks t ON d.truck_id = t.id
         WHERE t.status='approved' AND (LOWER(d.name) LIKE ? OR LOWER(d.description) LIKE ? OR LOWER(d.tags) LIKE ?)`,
        [like, like, like]
      );
    }
    const approvedIds = new Set(m().trucks.filter((t) => t.status === "approved").map((t) => t.id));
    return m().dishes
      .filter((d) => approvedIds.has(d.truck_id))
      .filter((d) => `${d.name} ${d.description} ${d.tags}`.toLowerCase().includes(kw))
      .map((d) => {
        const t = m().trucks.find((x) => x.id === d.truck_id);
        return { ...d, truck_name: t ? t.name : "" };
      });
  },

  // ---------- Users ----------
  async getUserByEmail(email) {
    if (usingMysql) {
      const rows = await query("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
      return rows[0] || null;
    }
    return m().users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null;
  },

  async createUser(data) {
    if (usingMysql) {
      const r = await query("INSERT INTO users (name, email, password, role) VALUES (?,?,?,?)", [data.name, data.email, data.password, data.role || "seller"]);
      return r.insertId;
    }
    const id = nextId("users");
    m().users.push({ id, role: "seller", ...data });
    return id;
  },

  // ---------- Location history ----------
  async getLocationHistory(truckId) {
    if (usingMysql) return query("SELECT * FROM location_history WHERE truck_id = ? ORDER BY created_at DESC", [truckId]);
    return m()
      .location_history.filter((l) => l.truck_id === Number(truckId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async addLocationHistory(data) {
    if (usingMysql) {
      await query("INSERT INTO location_history (truck_id, address, lat, lng) VALUES (?,?,?,?)", [data.truck_id, data.address, data.lat, data.lng]);
      return;
    }
    m().location_history.push({ id: nextId("location_history"), created_at: new Date(), ...data });
  },

  // ---------- Orders ----------
  async createOrder(order, items) {
    if (usingMysql) {
      const r = await query("INSERT INTO orders (truck_id, customer_name, pickup_time, total, status) VALUES (?,?,?,?,?)", [order.truck_id, order.customer_name, order.pickup_time, order.total, "preliminar"]);
      const orderId = r.insertId;
      for (const it of items) {
        await query("INSERT INTO order_items (order_id, dish_id, dish_name, qty, price) VALUES (?,?,?,?,?)", [orderId, it.dish_id, it.dish_name, it.qty, it.price]);
      }
      return orderId;
    }
    const orderId = nextId("orders");
    m().orders.push({ id: orderId, status: "preliminar", created_at: new Date(), ...order });
    for (const it of items) {
      m().order_items.push({ id: nextId("order_items"), order_id: orderId, ...it });
    }
    return orderId;
  },

  async getOrdersByTruck(truckId) {
    if (usingMysql) return query("SELECT * FROM orders WHERE truck_id = ? ORDER BY created_at DESC", [truckId]);
    return m().orders.filter((o) => o.truck_id === Number(truckId));
  },

  async getOrderById(id) {
    if (usingMysql) {
      const rows = await query("SELECT * FROM orders WHERE id = ?", [id]);
      const order = rows[0] || null;
      if (!order) return null;
      order.items = await query("SELECT * FROM order_items WHERE order_id = ?", [id]);
      return order;
    }
    const order = m().orders.find((o) => o.id === Number(id));
    if (!order) return null;
    return { ...order, items: m().order_items.filter((it) => it.order_id === Number(id)) };
  },

  // ---------- Admin: subscriptions / validation ----------
  async setSubscription(truckId, value) {
    return repo.updateTruck(truckId, { subscription: value });
  },
  async setStatus(truckId, value) {
    return repo.updateTruck(truckId, { status: value });
  },

  // ---------- Moderation / reports ----------
  async getReports() {
    if (usingMysql) {
      return query(
        "SELECT r.*, t.name AS truck_name FROM reports r JOIN trucks t ON r.truck_id = t.id ORDER BY r.resolved ASC, r.created_at DESC"
      );
    }
    return m()
      .reports.map((r) => {
        const t = m().trucks.find((x) => x.id === r.truck_id);
        return { ...r, truck_name: t ? t.name : "" };
      })
      .sort((a, b) => a.resolved - b.resolved);
  },

  async resolveReport(id) {
    if (usingMysql) {
      await query("UPDATE reports SET resolved = 1 WHERE id = ?", [id]);
      return;
    }
    const r = m().reports.find((x) => x.id === Number(id));
    if (r) r.resolved = 1;
  },
};

module.exports = { init, isMysql, repo };
