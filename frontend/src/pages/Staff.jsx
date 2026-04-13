import React, { useState, useEffect } from 'react';

const MENU = [
  { name: 'Classic Beef Burger', category: 'Burgers', price: 5.99, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&q=80' },
  { name: 'Cheese Burger Deluxe', category: 'Burgers', price: 7.49, image: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=200&q=80' },
  { name: 'Spicy Chicken Burger', category: 'Burgers', price: 6.99, image: 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=200&q=80' },
  { name: 'Double Patty Burger', category: 'Burgers', price: 9.99, image: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=200&q=80' },
  { name: 'Margherita Pizza (10")', category: 'Pizza', price: 8.99, image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=200&q=80' },
  { name: 'Pepperoni Feast (12")', category: 'Pizza', price: 11.99, image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=200&q=80' },
  { name: 'Veggie Supreme (10")', category: 'Pizza', price: 9.49, image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=200&q=80' },
  { name: 'BBQ Chicken Pizza (12")', category: 'Pizza', price: 12.49, image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=200&q=80' },
  { name: 'Regular Fries', category: 'Fries', price: 2.99, image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=200&q=80' },
  { name: 'Loaded Cheese Fries', category: 'Fries', price: 4.49, image: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=200&q=80' },
  { name: 'Jalapeno Loaded Fries', category: 'Fries', price: 5.29, image: 'https://images.unsplash.com/photo-1606755456206-b25206cde27e?w=200&q=80' },
  { name: 'Coca Cola', category: 'Drinks', price: 1.99, image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=200&q=80' },
  { name: 'Fresh Orange Juice', category: 'Drinks', price: 2.99, image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=200&q=80' },
  { name: 'Iced Tea', category: 'Drinks', price: 2.49, image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=200&q=80' },
  { name: 'Mineral Water', category: 'Drinks', price: 0.99, image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=200&q=80' },
  { name: 'Burger Meal', category: 'Combos', price: 10.99, image: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=200&q=80' },
  { name: 'Pizza Combo', category: 'Combos', price: 12.99, image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=200&q=80' },
];
const API = 'http://127.0.0.1:3001/api';
const TAX = 0.10;
const CATS = ['All', 'Burgers', 'Pizza', 'Fries', 'Drinks', 'Combos'];

// ─── Kitchen Display ───────────────────────────────────────────────────────────
function KitchenDisplay({ orders, onUpdate }) {
  const PENDING = orders.filter(o => ['pending', 'preparing', 'ready'].includes(o.status));

  return (
    <div className="p-4 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-black text-white">🍳 Kitchen Display</h2>
        <span className="bg-[#E4002B] text-white text-xs font-black px-3 py-1 rounded-full animate-pulse">
          {PENDING.length} active
        </span>
      </div>
      {PENDING.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4 opacity-10">🍳</div>
          <p className="text-[#330000] font-bold text-lg">All caught up!</p>
          <p className="text-[#440000] text-sm mt-1">No pending orders</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {PENDING.map(order => (
            <div key={order.id}
              className={`kitchen-card ${order.status}`}>
              <div className="bg-[#0A0A0A] px-4 py-2 flex justify-between items-center border-b border-[#1E0000]">
                <span className="font-black text-white text-lg">{order.id}</span>
                <span className={`badge ${
                  order.status === 'pending' ? 'badge-pending' :
                  order.status === 'preparing' ? 'badge-preparing' : 'badge-ready'
                }`}>
                  {order.status?.toUpperCase()}
                </span>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#440000] mb-2">
                  {order.type?.toUpperCase()} · {new Date(order.createdAt).toLocaleTimeString()}
                </div>
                <div className="space-y-1">
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="bg-[#E4002B] text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center">
                        {item.quantity}
                      </span>
                      <span className="font-bold text-white text-sm">{item.name}</span>
                    </div>
                  ))}
                </div>
                {order.status !== 'ready' && (
                  <button onClick={() => {
                    const next = order.status === 'pending' ? 'preparing' : 'ready';
                    onUpdate(order.id, next);
                  }}
                    className="w-full mt-3 btn-primary py-2 text-sm rounded-xl">
                    MARK AS {order.status === 'pending' ? 'PREPARING' : 'READY'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Cashier View ─────────────────────────────────────────────────────────────
function CashierView({ onOrder }) {
  const [cat, setCat] = useState('All');
  const [cart, setCart] = useState([]);
  const [pay, setPay] = useState('cash');
  const filtered = cat === 'All' ? MENU : MENU.filter(i => i.category === cat);

  const add = (item) => setCart(p => { const ex = p.find(i => i.name === item.name); return ex ? p.map(i => i.name === item.name ? { ...i, qty: i.qty + 1 } : i) : [...p, { ...item, qty: 1 }]; });
  const chg = (n, d) => setCart(p => p.map(i => i.name === n ? { ...i, qty: Math.max(0, i.qty + d) } : i).filter(i => i.qty > 0));
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = sub * TAX;
  const total = sub + tax;

  let counter = parseInt(localStorage.getItem('ff_order_counter') || '0');
  const nextId = () => { counter++; localStorage.setItem('ff_order_counter', String(counter)); const t = new Date().toISOString().slice(0, 10).replace(/-/g, ''); return `ORD-${t}-${String(counter).padStart(4, '0')}`; };
  const orderId = nextId();

  const checkout = async () => {
    if (!cart.length) return;
    const id = orderId;
    const order = { id, customerName: 'Cashier', type: 'pickup', items: cart.map(i => ({ name: i.name, price: i.price, quantity: i.qty })), subtotal: sub, tax, discount: 0, total, paymentMethod: pay, splitCount: 1 };
    try {
      const res = await fetch(`${API}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) });
      if (res.ok) { const saved = await res.json(); }
      else { const retryId = nextId(); order.id = retryId; await fetch(`${API}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) }); }
    } catch {}
    onOrder(); setCart([]);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Category tabs */}
      <div className="bg-black border-b border-[#1E0000] px-4 py-2 flex gap-1 overflow-x-auto">
        {CATS.map(c => (
          <button key={c} onClick={() => setCat(c)}
            className={`px-4 py-1.5 rounded-full font-bold text-xs whitespace-nowrap transition-all ${
              cat === c ? 'bg-[#E4002B] text-white' : 'text-[#660000] hover:text-white'
            }`}>
            {c}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Menu grid */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-3 gap-2">
            {filtered.map(item => (
              <div key={item.name} onClick={() => add(item)}
                className="pos-item">
                <img src={item.image} alt={item.name} className="w-full h-16 object-cover" loading="lazy" />
                <div className="p-2">
                  <div className="text-xs font-bold text-white leading-tight truncate">{item.name}</div>
                  <div className="text-[#E4002B] font-black text-sm">${item.price.toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart */}
        <div className="pos-cart w-72 flex flex-col">
          <div className="bg-[#E4002B] text-white px-4 py-2 flex justify-between items-center">
            <span className="font-black text-sm">🛒 Cart</span>
            <span className="text-xs font-bold opacity-80">{cart.reduce((n, i) => n + i.qty, 0)} items</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {cart.length === 0 ? (
              <div className="text-center text-[#220000] text-xs mt-8">Tap items to add</div>
            ) : cart.map(item => (
              <div key={item.name} className="flex items-center gap-1 bg-[#0A0A0A] border border-[#1E0000] rounded-lg p-2">
                <div className="flex-1 text-xs font-medium text-[#660000] truncate">{item.name}</div>
                <button onClick={() => chg(item.name, -1)}
                  className="w-6 h-6 bg-[#0A0A0A] border border-[#1E0000] rounded-full text-xs font-black text-[#660000] hover:border-[#E4002B]">−</button>
                <span className="w-4 text-center text-xs font-black text-white">{item.qty}</span>
                <button onClick={() => chg(item.name, 1)}
                  className="w-6 h-6 bg-[#E4002B] rounded-full text-xs font-black text-white hover:bg-[#FF1133]">+</button>
              </div>
            ))}
          </div>
          <div className="border-t border-[#1E0000] p-3 space-y-2">
            <div className="flex justify-between text-xs text-[#440000]"><span>Subtotal</span><span>${sub.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs text-[#440000]"><span>Tax</span><span>${tax.toFixed(2)}</span></div>
            <div className="flex justify-between text-lg font-black border-t border-[#1E0000] pt-2"><span className="text-white">Total</span><span className="text-[#E4002B]">${total.toFixed(2)}</span></div>
            <div className="grid grid-cols-3 gap-1">
              {[{ v: 'cash', l: '💵' }, { v: 'card', l: '💳' }, { v: 'online', l: '📱' }].map(({ v, l }) => (
                <button key={v} onClick={() => setPay(v)}
                  className={`py-2 rounded-xl font-bold text-sm ${pay === v ? 'bg-green-800 text-white' : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000]'}`}>{l}</button>
              ))}
            </div>
            <button onClick={checkout} disabled={!cart.length}
              className="w-full bg-[#E4002B] hover:bg-[#FF1133] disabled:bg-[#1A0000] text-white font-black py-3 rounded-xl text-sm transition-all shadow-btn">
              {cart.length ? `CHECKOUT $${total.toFixed(2)}` : 'ADD ITEMS'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Staff ───────────────────────────────────────────────────────────────
export default function Staff() {
  const [view, setView] = useState('kitchen');
  const [orders, setOrders] = useState([]);
  const [trigger, setTrigger] = useState(0);

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${API}/orders`);
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch {}
  };

  useEffect(() => { fetchOrders(); }, [trigger]);
  useEffect(() => {
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const updateStatus = async (id, status) => {
    await fetch(`${API}/orders/${id}/status`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setTrigger(t => t + 1);
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-black">
      {/* View toggle */}
      <div className="bg-black border-b border-[#1E0000]">
        <div className="flex">
          {[
            { v: 'kitchen', l: '🍳 Kitchen' },
            { v: 'cashier', l: '💰 Cashier' },
          ].map(({ v, l }) => (
            <button key={v} onClick={() => setView(v)}
              className={`flex-1 py-3 font-black text-sm transition-all ${
                view === v
                  ? 'bg-[#E4002B] text-white shadow-glow'
                  : 'text-[#660000] hover:bg-[#0A0A0A] hover:text-white'
              }`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {view === 'kitchen'
          ? <KitchenDisplay orders={orders} onUpdate={updateStatus} />
          : <CashierView onOrder={() => setTrigger(t => t + 1)} />
        }
      </div>
    </div>
  );
}
