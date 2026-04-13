# FastFood POS System — Specification

## 1. Concept & Vision

A fast-food restaurant ordering + billing system combining a mobile-first customer app with a professional POS terminal. Think KFC self-order kiosk meets Uber Eats. Clean, fast, touch-optimized — every interaction under 3 seconds.

## 2. Design Language

- **Aesthetic:** Bold red-on-dark, utilitarian speed — like a well-designed vending machine UI
- **Colors:**
  - Primary: `#E63946` (red)
  - Secondary: `#1D1D1D` (charcoal)
  - Background: `#F8F8F8`
  - Card BG: `#FFFFFF`
  - Text: `#1D1D1D`
  - Muted: `#9CA3AF`
  - Success: `#22C55E`
  - Warning: `#F59E0B`
- **Typography:** Inter (Google Fonts), system-ui fallback
- **Spacing:** 8px base unit, generous padding on touch targets
- **Motion:** Minimal — fast feedback only, 150ms transitions

## 3. Layout & Structure

### Customer App (/)
- Header with logo + cart icon
- Category tabs (horizontal scroll on mobile)
- Menu grid (2-col mobile, 3-col tablet+)
- Floating cart button (mobile)

### POS Screen (/pos)
- 3-column layout: [Category Tabs | Menu Grid | Order Ticket]
- Full height, no scroll on main sections
- Right panel scrolls if order is long

### Admin (/admin)
- Top tab navigation
- Content area below

### Staff (/staff)
- Toggle Kitchen / Cashier view

## 4. Features

### Customer
- Browse menu by category
- Add to cart with qty control
- Checkout (pickup/delivery + payment)
- Real-time order status
- Order history + re-order

### POS Billing
- Auto order ID (ORD-XXXX, localStorage counter)
- Add items from menu grid
- Qty +/− per line item
- 10% GST tax auto-calculated
- Discount (% or $) applied manually
- Split billing (1/2/3 ways)
- Payment method: CASH / CARD / ONLINE
- Checkout → saves order + clears cart
- Print Receipt (browser print dialog, receipt-only CSS)

### Admin
- CRUD menu items
- Real-time orders with status management
- Daily sales + popular items reports
- Refund/cancel orders

### Staff
- Kitchen: see incoming orders, mark preparing/ready
- Cashier: quick checkout

## 5. Technical Approach

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** SQLite (better-sqlite3)
- **Real-time:** Socket.IO
- **Auth:** JWT (admin/staff only; customers use session)
- **Receipt:** Browser print with @media print CSS

## 6. Data Model

### Menu Items
`id, name, category, price, description, imageUrl, isAvailable`

### Categories
`id, name, sortOrder`

### Orders
`id (ORD-XXXX), customerId, type (delivery|pickup), status, items (JSON), subtotal, tax, discount, total, paymentMethod, createdAt`

### Users
`id, name, email, password, role (admin|staff|customer)`

## 7. Menu Seed Data

**Burgers:** Classic Beef Burger $5.99 | Cheese Deluxe $7.49 | Spicy Chicken $6.99 | Double Patty $9.99  
**Pizza:** Margherita 10" $8.99 | Pepperoni 12" $11.99 | Veggie Supreme $9.49 | BBQ Chicken $12.49  
**Fries:** Regular $2.99 | Loaded Cheese $4.49 | Jalapeño Loaded $5.29  
**Drinks:** Cola $1.99 | Orange Juice $2.99 | Iced Tea $2.49 | Water $0.99  
**Combos:** Burger Meal $10.99 | Pizza Combo $12.99

**Default Admin:** admin@fastfood.com / admin123