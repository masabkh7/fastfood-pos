const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'fastfood.db');
let db = null;

// ─── sql.js helpers ──────────────────────────────────────────────────────────
function all(database, sql, params = []) {
  const stmt = database.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function get(database, sql, params = []) {
  const stmt = database.prepare(sql);
  if (params.length) stmt.bind(params);
  let row = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row;
}

function run(database, sql, params = []) {
  database.run(sql, params);
  saveDb(database);
}

function saveDb(database) {
  try {
    const data = database.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch {}
}

// ─── Init ────────────────────────────────────────────────────────────────────
async function getDb() {
  if (db) return db;
  const SQL = await initSqlJs();
  try {
    const buf = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buf);
  } catch {
    db = new SQL.Database();
  }
  initSchema(db);
  seedAll(db);
  return db;
}

function initSchema(database) {
  database.run(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, sortOrder INTEGER DEFAULT 0)`);
  database.run(`CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
    price REAL NOT NULL, description TEXT DEFAULT '', imageUrl TEXT DEFAULT '',
    isAvailable INTEGER DEFAULT 1, createdAt TEXT DEFAULT CURRENT_TIMESTAMP)`);
  database.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE,
    password TEXT NOT NULL, role TEXT DEFAULT 'customer', createdAt TEXT DEFAULT CURRENT_TIMESTAMP)`);
  database.run(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, customerId INTEGER, customerName TEXT, type TEXT DEFAULT 'pickup',
    status TEXT DEFAULT 'pending', items TEXT DEFAULT '[]', subtotal REAL DEFAULT 0,
    tax REAL DEFAULT 0, discount REAL DEFAULT 0, total REAL DEFAULT 0,
    paymentMethod TEXT DEFAULT 'cash', splitCount INTEGER DEFAULT 1,
    notes TEXT DEFAULT '', tableNumber TEXT DEFAULT '', cashierName TEXT DEFAULT '',
    createdAt INTEGER DEFAULT (CAST((julianday('now') - 2440587.5)*86400000 AS INTEGER)),
    updatedAt INTEGER DEFAULT (CAST((julianday('now') - 2440587.5)*86400000 AS INTEGER)))`);
  // Fix existing UTC-text createdAt → Unix ms for timezone-safe comparison
  database.run(`UPDATE orders SET createdAt = CAST((julianday(createdAt) - 2440587.5)*86400000 AS INTEGER), updatedAt = CAST((julianday(updatedAt) - 2440587.5)*86400000 AS INTEGER) WHERE typeof(createdAt) = 'text' AND createdAt LIKE '%:%'`);
  database.run(`CREATE TABLE IF NOT EXISTS daily_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT UNIQUE, totalOrders INTEGER DEFAULT 0,
    totalSales REAL DEFAULT 0, totalTax REAL DEFAULT 0, totalDiscount REAL DEFAULT 0)`);
  database.run(`CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
    unit TEXT DEFAULT 'pcs', currentStock REAL DEFAULT 0, lowStockThreshold REAL DEFAULT 0,
    purchasePrice REAL DEFAULT 0, supplier TEXT DEFAULT '', notes TEXT DEFAULT '',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP, updatedAt TEXT DEFAULT CURRENT_TIMESTAMP)`);
}

function seedAll(database) {
  // ── Pakistani Fast Food Menu ──
  const cats = [
    { name: 'Burgers',       sortOrder: 1 },
    { name: 'Pizza',         sortOrder: 2 },
    { name: 'Fried Chicken', sortOrder: 3 },
    { name: 'Rolls & Wraps', sortOrder: 4 },
    { name: 'Biryani & Rice',sortOrder: 5 },
    { name: 'Sides',         sortOrder: 6 },
    { name: 'Drinks',        sortOrder: 7 },
    { name: 'Combos',        sortOrder: 8 },
  ];
  cats.forEach(c => {
    try { database.run('INSERT OR IGNORE INTO categories (name, sortOrder) VALUES (?, ?)', [c.name, c.sortOrder]); } catch {}
  });

  const items = [
    // ── Burgers ──
    {
      name: 'Zinger Burger',
      category: 'Burgers',
      price: 650,
      description: 'Crispy fried chicken fillet with lettuce, mayo and zesty sauce'
    },
    {
      name: 'Chapli Burger',
      category: 'Burgers',
      price: 550,
      description: 'Authentic chapli kabab patty with mint chutney and onions'
    },
    {
      name: 'Chicken Tikka Burger',
      category: 'Burgers',
      price: 580,
      description: 'Smoky chicken tikka patty with tandoori mayo and pickles'
    },
    {
      name: 'Seekh Kabab Burger',
      category: 'Burgers',
      price: 520,
      description: 'Juicy beef seekh kabab with raita and fresh salad'
    },
    {
      name: 'Double Decker Burger',
      category: 'Burgers',
      price: 850,
      description: 'Two patties, double cheese, special sauce and crispy onions'
    },
    {
      name: 'Mighty Zinger',
      category: 'Burgers',
      price: 780,
      description: 'Extra large zinger fillet with jalapenos and cheese'
    },
    {
      name: 'Veggie Delight Burger',
      category: 'Burgers',
      price: 420,
      description: 'Crispy veggie patty with fresh vegetables and Thousand Island dressing'
    },

    // ── Pizza ──
    {
      name: 'Chicken Tikka Pizza (10")',
      category: 'Pizza',
      price: 1100,
      description: 'Tandoori chicken tikka, onions, capsicum with spicy marinara'
    },
    {
      name: ' Fajita Pizza (10")',
      category: 'Pizza',
      price: 1150,
      description: 'Grilled chicken strips, bell peppers, onions and Mexican sauce'
    },
    {
      name: 'Afghani Pizza (10")',
      category: 'Pizza',
      price: 1200,
      description: 'Creamy Afghani-style chicken with olives and jalapenos'
    },
    {
      name: 'BBQ Chicken Pizza (12")',
      category: 'Pizza',
      price: 1350,
      description: 'Smoky BBQ sauce, grilled chicken, red onions and cilantro'
    },
    {
      name: 'Pepperoni Feast (12")',
      category: 'Pizza',
      price: 1400,
      description: 'Extra pepperoni, mozzarella and rich tomato base'
    },
    {
      name: 'Super Supreme (12")',
      category: 'Pizza',
      price: 1550,
      description: 'Chicken tikka, pepperoni, mushrooms, olives and jalapenos'
    },
    {
      name: 'Veggie Supreme (10")',
      category: 'Pizza',
      price: 950,
      description: 'Bell peppers, mushrooms, olives, onions and fresh tomatoes'
    },
    {
      name: 'Margherita (10")',
      category: 'Pizza',
      price: 850,
      description: 'Fresh mozzarella, basil and tangy tomato sauce'
    },

    // ── Fried Chicken ──
    {
      name: 'Chicken Box (6 Pcs)',
      category: 'Fried Chicken',
      price: 750,
      description: '6 pieces of crispy fried chicken with special spice mix'
    },
    {
      name: 'Chicken Bucket (12 Pcs)',
      category: 'Fried Chicken',
      price: 1350,
      description: '12 pieces crispy fried chicken — party size'
    },
    {
      name: 'Chicken Wings (8 Pcs)',
      category: 'Fried Chicken',
      price: 650,
      description: '8 crispy wings with your choice of sauce: hot, BBQ or honey garlic'
    },
    {
      name: 'Chicken Nuggets (10 Pcs)',
      category: 'Fried Chicken',
      price: 480,
      description: 'Golden nuggets with smoky dip or ketchup'
    },
    {
      name: 'Popcorn Chicken',
      category: 'Fried Chicken',
      price: 380,
      description: 'Bite-sized crispy popcorn chicken, served with dip'
    },
    {
      name: 'Chicken Strips (4 Pcs)',
      category: 'Fried Chicken',
      price: 580,
      description: '4 crispy chicken breast strips with honey mustard dip'
    },

    // ── Rolls & Wraps ──
    {
      name: 'Chicken Chapli Roll',
      category: 'Rolls & Wraps',
      price: 380,
      description: 'Savory chapli kabab wrapped in fresh paratha with chutneys'
    },
    {
      name: 'Chicken Tikka Roll',
      category: 'Rolls & Wraps',
      price: 400,
      description: 'Tandoori chicken tikka with mint mayo rolled in chapatti'
    },
    {
      name: 'Seekh Kabab Roll',
      category: 'Rolls & Wraps',
      price: 420,
      description: 'Juicy beef seekh kabab with raita in freshly baked paratha'
    },
    {
      name: 'Zinger Roll',
      category: 'Rolls & Wraps',
      price: 450,
      description: 'Crispy zinger strips with lettuce and mayo in a soft bun wrap'
    },
    {
      name: 'Malai Boti Roll',
      category: 'Rolls & Wraps',
      price: 480,
      description: 'Tender malai boti with mint chutney in paratha'
    },
    {
      name: 'Chicken Paratha Roll',
      category: 'Rolls & Wraps',
      price: 350,
      description: 'Shredded chicken with omelette and chutney rolled in paratha'
    },

    // ── Biryani & Rice ──
    {
      name: 'Chicken Biryani',
      category: 'Biryani & Rice',
      price: 450,
      description: 'Aromatic basmati rice with tender chicken, biryani masala and raita'
    },
    {
      name: 'Mutton Biryani',
      category: 'Biryani & Rice',
      price: 620,
      description: 'Premium mutton cooked in slow spices with fragrant rice'
    },
    {
      name: 'Chicken Pulao',
      category: 'Biryani & Rice',
      price: 400,
      description: 'Mildly spiced chicken cooked with long-grain basmati rice'
    },
    {
      name: 'Fried Rice (Chicken)',
      category: 'Biryani & Rice',
      price: 380,
      description: 'Wok-tossed rice with chicken, eggs and vegetables'
    },
    {
      name: 'Chicken Karahi Rice',
      category: 'Biryani & Rice',
      price: 480,
      description: 'Rice served with chicken karahi gravy and salad'
    },

    // ── Sides ──
    {
      name: 'Regular Fries',
      category: 'Sides',
      price: 220,
      description: 'Golden crispy fries with a hint of salt'
    },
    {
      name: 'Loaded Cheese Fries',
      category: 'Sides',
      price: 450,
      description: 'Fries loaded with cheese sauce, jalapenos and crispy bacon'
    },
    {
      name: 'Masala Fries',
      category: 'Sides',
      price: 280,
      description: 'Fries dusted with desi chatpata masala'
    },
    {
      name: 'Coleslaw',
      category: 'Sides',
      price: 180,
      description: 'Creamy cabbage and carrot coleslaw'
    },
    {
      name: 'Mashed Potatoes',
      category: 'Sides',
      price: 200,
      description: 'Creamy buttery mashed potatoes with gravy'
    },
    {
      name: 'Garlic Bread (4 Pcs)',
      category: 'Sides',
      price: 280,
      description: 'Toasted bread with garlic butter and herbs'
    },
    {
      name: '4 Piece Samosas (2 pcs)',
      category: 'Sides',
      price: 200,
      description: 'Crispy samosas filled with spiced potatoes and peas'
    },

    // ── Drinks ──
    {
      name: 'Coca Cola (Regular)',
      category: 'Drinks',
      price: 120,
      description: 'Ice cold Coca Cola'
    },
    {
      name: 'Pepsi (Regular)',
      category: 'Drinks',
      price: 120,
      description: 'Ice cold Pepsi'
    },
    {
      name: 'Mirinda',
      category: 'Drinks',
      price: 120,
      description: 'Orange soda'
    },
    {
      name: '7Up',
      category: 'Drinks',
      price: 120,
      description: 'Refreshing lemon-lime soda'
    },
    {
      name: 'Fresh Orange Juice',
      category: 'Drinks',
      price: 250,
      description: 'Freshly squeezed orange juice'
    },
    {
      name: 'Mango Shake',
      category: 'Drinks',
      price: 280,
      description: 'Thick and creamy mango milkshake'
    },
    {
      name: 'Rooh Afza Lassi',
      category: 'Drinks',
      price: 220,
      description: 'Sweet rose-flavored yogurt drink — refreshing desi cooler'
    },
    {
      name: 'Mango Lassi',
      category: 'Drinks',
      price: 250,
      description: 'Creamy yogurt blended with fresh mango pulp'
    },
    {
      name: 'Shikanji',
      category: 'Drinks',
      price: 150,
      description: 'Spiced lemonade with chaat masala and fresh mint'
    },
    {
      name: 'Mineral Water',
      category: 'Drinks',
      price: 80,
      description: 'Nestle Pure Life 500ml'
    },

    // ── Combos ──
    {
      name: 'Zinger Meal',
      category: 'Combos',
      price: 950,
      description: 'Zinger Burger + Regular Fries + Coca Cola (Save ₨ 120)'
    },
    {
      name: 'Chapli Meal',
      category: 'Combos',
      price: 850,
      description: 'Chapli Burger + Fries + Drink (Save ₨ 90)'
    },
    {
      name: 'Pizza Deal (10")',
      category: 'Combos',
      price: 1350,
      description: 'Any 10" Pizza + Garlic Bread + 1.5L Drink (Save ₨ 200)'
    },
    {
      name: 'Chicken Bucket Meal',
      category: 'Combos',
      price: 1650,
      description: '6 Pcs Chicken Box + Fries + 2L Drink (Save ₨ 250)'
    },
    {
      name: 'Biryani Deal',
      category: 'Combos',
      price: 750,
      description: 'Chicken Biryani + Raita + Shikanji (Save ₨ 100)'
    },
    {
      name: 'Roll Combo',
      category: 'Combos',
      price: 650,
      description: 'Any 2 Rolls + Fries + Drink (Save ₨ 120)'
    },
    {
      name: 'Family Feast',
      category: 'Combos',
      price: 2850,
      description: '12 Pcs Chicken Bucket + 2 Zinger Burgers + 2L Drink + Fries'
    },
  ];

  items.forEach(i => {
    try { database.run('INSERT OR IGNORE INTO menu_items (name, category, price, description, imageUrl) VALUES (?, ?, ?, ?, ?)', [i.name, i.category, i.price, i.description, '']); } catch {}
  });

  try {
    const existing = get(database, "SELECT id FROM users WHERE email = 'admin@fastfood.com'");
    if (!existing) {
      const hash = bcrypt.hashSync('admin123', 10);
      database.run("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", ['Admin', 'admin@fastfood.com', hash, 'admin']);
    }
  } catch {}
  saveDb(database);
}

module.exports = { getDb, all, get, run, saveDb };
