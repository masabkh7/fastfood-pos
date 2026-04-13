# FastFood POS System 🍔

A complete fast-food restaurant ordering + billing POS system with dual thermal printer support.

---

## 🚀 Quick Start

### 1. Start the Backend
```bash
cd backend
npm install
node server.js
```
API running at **http://localhost:3001**

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
App running at **http://localhost:5173**

---

## 📱 Apps & URLs

| App | URL | Purpose |
|-----|-----|---------|
| Customer App | http://localhost:5173/ | Browse menu, order, pay |
| POS Terminal | http://localhost:5173/pos | Billing + checkout (touch screen) |
| Staff Panel | http://localhost:5173/staff | Kitchen display + cashier |
| Admin Panel | http://localhost:5173/admin | Menu CRUD, orders, reports |

---

## 🔐 Default Login
- **Email:** admin@fastfood.com
- **Password:** admin123

---

## 🖨️ Dual Printer System

### Overview
When a cashier places an order, the system automatically prints:
1. **Kitchen Order Ticket (KOT)** → Kitchen printer (IP configured below)
2. **Customer Receipt** → Bill printer (IP configured below)

### Printer Configuration
Edit `backend/config/printers.env`:
```
KITCHEN_PRINTER_HOST=192.168.0.101
KITCHEN_PRINTER_PORT=9100
BILL_PRINTER_HOST=192.168.0.102
BILL_PRINTER_PORT=9100
```

> **Important:** Set these to the actual IP addresses of your thermal printers. Both should be 80mm ESC/POS compatible LAN receipt printers.

### How It Works
- Both printers are LAN-based (TCP socket, port 9100)
- Prints are fire-and-forget (API responds immediately, printing happens async)
- If a printer is unreachable, it retries up to 2 times with 500ms delay
- Errors are logged to the server console

---

## 🧾 Kitchen Order Ticket Format

```
================================
        KITCHEN ORDER
================================
Order No : ORD-20260407-0003
Table No : 05
Date     : Apr 07 2026
Time     : 07:30 PM
================================
ITEMS:
--------------------------------
  2 x Classic Beef Burger
  1 x Loaded Cheese Fries
  3 x Coca Cola

Special Notes:
  No onions on burger
================================
        ** KITCHEN COPY **
```

*(No prices shown — for kitchen prep only)*

---

## 🧾 Customer Receipt Format

```
================================
        FASTFOOD POS
     Eat Fresh, Eat Fast!
================================
          بذررس سیوا
Order No : ORD-20260407-0003
Table No : 05
Date     : Apr 07 2026
Time     : 07:30 PM
Cashier  : John
================================
ITEM                     PRICE
--------------------------------
Classic Beef Burger x2     11.98
Loaded Cheese Fries         4.49
Coca Cola x3                5.97
================================
Subtotal:                22.44
Tax (10%):                2.24
================================
TOTAL:                   24.68
================================
Payment  : CASH
Type     : DINE IN
================================

        Thank You!
    Please visit again
    ===============
    ** CUSTOMER COPY **
```

---

## 📡 API Endpoints

### POST /api/orders
Create a new order (auto-prints both tickets)

**Request:**
```json
{
  "customerName": "Ahmed Khan",
  "type": "dine_in",
  "paymentMethod": "cash",
  "tableNumber": "05",
  "cashierName": "John",
  "items": [
    { "name": "Classic Beef Burger", "price": 5.99, "quantity": 2 },
    { "name": "Loaded Cheese Fries", "price": 4.49, "quantity": 1 },
    { "name": "Coca Cola", "price": 1.99, "quantity": 3 }
  ],
  "subtotal": 22.44,
  "tax": 2.24,
  "discount": 0,
  "total": 24.68,
  "notes": "No onions on burger"
}
```

**Response (201):**
```json
{
  "id": "ORD-20260407-0003",
  "status": "pending",
  "type": "dine_in",
  "items": [...],
  "total": 24.68
}
```

### GET /api/orders
List all orders. Query params: `?status=pending&date=2026-04-07`

### PUT /api/orders/:id/status
Update order status: `pending` → `preparing` → `ready` → `completed`

### POST /api/orders/:id/reprint
Reprint customer receipt for an existing order.

### POST /api/orders/:id/reprint-kitchen
Reprint kitchen ticket for an existing order.

---

## 🛠 Architecture

```
backend/
├── server.js                    # Express entry point
├── config/
│   └── printers.env             # Printer IPs + settings
├── controllers/
│   └── ordersController.js      # Order CRUD + print dispatch
├── services/
│   ├── printerService.js        # TCP printing + receipt builders
│   └── escpos.js               # ESC/POS command constants
├── db/
│   └── database.js             # SQLite (sql.js) schema + seed
└── routes/
    ├── orders.js
    ├── menu.js
    ├── auth.js
    ├── reports.js
    └── receipts.js
```

### MVC Pattern
- **Routes** (`routes/`) — Map URLs to controller actions
- **Controllers** (`controllers/`) — Business logic, validation, print dispatch
- **Services** (`services/`) — Low-level: TCP printing, ESC/POS formatting
- **Config** (`config/`) — Printer IPs, timeouts, retries

---

## 🖥️ Connecting Thermal Printers

### Step 1: Find the Printer IP
Check your printer's network settings or print a test page.
Common IPs: `192.168.0.100`, `192.168.1.100`, `192.168.0.101`

### Step 2: Set in Config
Edit `backend/config/printers.env`:
```bash
KITCHEN_PRINTER_HOST=192.168.0.101   # Change to your kitchen printer IP
BILL_PRINTER_HOST=192.168.0.102     # Change to your bill printer IP
```

### Step 3: Restart Backend
```bash
node server.js
```

### Compatible Printers
Any ESC/POS compatible 80mm thermal receipt printer with LAN port:
- Epson TM-T82X / TM-T82II
- Star TSP100 ECO / TSP143III
- BIXOLON SRP-350III
- Gprinter GP-5860III
- Custom branded thermal printers

---

## ✨ Features

### POS Billing (`/pos`)
- Touch-friendly grid menu with category tabs
- Live cart with qty +/- controls
- Auto tax (10% GST)
- Discount (% or $)
- Split billing (1 / 2 / 3 ways)
- Payment methods: Cash / Card / Online
- Checkout → saves order + auto-prints both receipts
- Print receipt (thermal + browser print)
- Auto-generated Order IDs (ORD-YYYYMMDD-XXXX)

### Auto-Print on Checkout
Every order placed via `/api/orders` automatically:
1. Saves to database
2. Prints Kitchen Order Ticket (no prices)
3. Prints Customer Receipt (with prices + Urdu header)

### Reprint Endpoints
- `POST /api/orders/:id/reprint` — Customer receipt
- `POST /api/orders/:id/reprint-kitchen` — Kitchen ticket

---

## 🛠 Tech Stack

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** SQLite (sql.js — pure JS, no native deps)
- **Printing:** TCP sockets + raw ESC/POS commands
- **Real-time:** Socket.IO
- **Auth:** JWT
