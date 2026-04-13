import React, { useState } from 'react';

const MENU_DATA = [
  { name: 'Classic Beef Burger', category: 'Burgers', price: 5.99, description: 'Juicy beef patty with lettuce, tomato and special sauce', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80' },
  { name: 'Cheese Burger Deluxe', category: 'Burgers', price: 7.49, description: 'Double cheese, pickles, onions, extra patty', image: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&q=80' },
  { name: 'Spicy Chicken Burger', category: 'Burgers', price: 6.99, description: 'Crispy chicken fillet with jalapenos and spicy mayo', image: 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=400&q=80' },
  { name: 'Double Patty Burger', category: 'Burgers', price: 9.99, description: 'Two beef patties with cheese and bacon', image: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=400&q=80' },
  { name: 'Margherita Pizza (10")', category: 'Pizza', price: 8.99, description: 'Tomato sauce, fresh mozzarella, basil', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&q=80' },
  { name: 'Pepperoni Feast (12")', category: 'Pizza', price: 11.99, description: 'Extra pepperoni, mozzarella, tomato sauce', image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400&q=80' },
  { name: 'Veggie Supreme (10")', category: 'Pizza', price: 9.49, description: 'Bell peppers, mushrooms, olives, onions', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&q=80' },
  { name: 'BBQ Chicken Pizza (12")', category: 'Pizza', price: 12.49, description: 'BBQ sauce, grilled chicken, red onions, cilantro', image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=80' },
  { name: 'Regular Fries', category: 'Fries', price: 2.99, description: 'Golden crispy fries with salt', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80' },
  { name: 'Loaded Cheese Fries', category: 'Fries', price: 4.49, description: 'Fries loaded with cheese sauce and bacon bits', image: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=400&q=80' },
  { name: 'Jalapeno Loaded Fries', category: 'Fries', price: 5.29, description: 'Cheese fries with jalapenos and sour cream', image: 'https://images.unsplash.com/photo-1606755456206-b25206cde27e?w=400&q=80' },
  { name: 'Coca Cola', category: 'Drinks', price: 1.99, description: 'Ice cold Coca Cola', image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&q=80' },
  { name: 'Fresh Orange Juice', category: 'Drinks', price: 2.99, description: 'Freshly squeezed orange juice', image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80' },
  { name: 'Iced Tea', category: 'Drinks', price: 2.49, description: 'Refreshing iced tea', image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80' },
  { name: 'Mineral Water', category: 'Drinks', price: 0.99, description: '500ml bottled water', image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400&q=80' },
  { name: 'Burger Meal', category: 'Combos', price: 10.99, description: 'Burger + Fries + Drink (save $2.00)', image: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=400&q=80' },
  { name: 'Pizza Combo', category: 'Combos', price: 12.99, description: 'Pizza + Drink (save $1.50)', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&q=80' },
];
const CATEGORIES = ['All', 'Burgers', 'Pizza', 'Fries', 'Drinks', 'Combos'];
const TAX_RATE = 0.10;
const CAT_ICONS = { All: '🍽️', Burgers: '🍔', Pizza: '🍕', Fries: '🍟', Drinks: '🥤', Combos: '🎁' };

let counter = parseInt(localStorage.getItem('ff_order_counter') || '0');
function nextId() {
  counter++;
  localStorage.setItem('ff_order_counter', String(counter));
  const t = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `ORD-${t}-${String(counter).padStart(4, '0')}`;
}

// ─── Cancel Button ───────────────────────────────────────────────────────────────
function CancelOrderButton({ orderId, remainingSecs, onCancelled }) {
  const [cancelling, setCancelling] = useState(false);
  const [countdown, setCountdown] = useState(remainingSecs);

  React.useEffect(() => {
    if (remainingSecs <= 0) return;
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSecs]);

  const handleCancel = async () => {
    if (!window.confirm(`Cancel this order?\nYou have ${countdown}s remaining.`)) return;
    setCancelling(true);
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/cancel`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cancelledBy: 'Customer' }),
      });
      const data = await res.json();
      if (res.ok || data.success) { onCancelled(); }
      else { alert(data.message || 'Cannot cancel this order.'); }
    } catch { alert('Failed to cancel. Try again.'); }
    setCancelling(false);
  };

  if (countdown <= 0) {
    return <span className="text-[#555555] text-xs">⏰ Cancel window closed</span>;
  }

  return (
    <button onClick={handleCancel} disabled={cancelling}
      className="bg-[#E4002B] hover:bg-[#B8001F] disabled:bg-[#333333] text-white text-xs font-bold px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-btn">
      {cancelling ? '⚙️' : '✖'} {cancelling ? 'Cancelling...' : `Cancel (${countdown}s)`}
    </button>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CustomerApp() {
  const [cat, setCat] = useState('All');
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('pickup');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [tab, setTab] = useState('menu');
  const [orderHistory, setOrderHistory] = useState([]);

  const filtered = cat === 'All' ? MENU_DATA : MENU_DATA.filter(i => i.category === cat);

  const addItem = (item) => setCart(p => {
    const ex = p.find(i => i.name === item.name);
    return ex ? p.map(i => i.name === item.name ? { ...i, qty: i.qty + 1 } : i) : [...p, { ...item, qty: 1 }];
  });

  const changeQty = (name, delta) => setCart(p => {
    const u = p.map(i => i.name === name ? { ...i, qty: Math.max(0, i.qty + delta) } : i);
    return u.filter(i => i.qty > 0);
  });

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const orderId = nextId();
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    const order = {
      id: orderId, customerName: 'Guest', type: orderType,
      items: cart.map(i => ({ name: i.name, price: i.price, quantity: i.qty })),
      subtotal, tax, discount: 0, total, paymentMethod, splitCount: 1,
      createdAt: new Date().toISOString(),
    };
    try {
      const res = await fetch('http://127.0.0.1:3001/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      if (res.ok) { const saved = await res.json(); order.id = saved.id; }
    } catch {}
    setOrderHistory(prev => [order, ...prev]);
    setCart([]);
    setTab('orders');
  };

  const handleOrderCancelled = (orderId) => {
    setOrderHistory(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
  };

  const STATUS_COLOR = {
    pending: 'badge-pending', preparing: 'badge-preparing',
    ready: 'badge-ready', completed: 'badge-completed', cancelled: 'badge-cancelled',
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {/* ── Hero ── */}
      <div className="hero-gradient border-b border-[#2A2A2A] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 py-12 md:py-16 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <div className="inline-block bg-[#E4002B] text-white text-xs font-black px-4 py-1 rounded-full mb-4 tracking-wider uppercase animate-pulse">
                🔥 Hot & Fresh
              </div>
              <h1 className="text-4xl md:text-5xl font-black leading-tight mb-3">
                <span className="text-white">Craving</span><br />
                <span className="text-[#E4002B]">Something</span><br />
                <span className="text-white">Delicious?</span>
              </h1>
              <p className="text-[#888888] text-lg mb-8 max-w-md">Fresh burgers, crispy fries, and more. Order now and taste the difference.</p>
              <button onClick={() => document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-primary text-lg px-8 py-4 rounded-xl">
                Order Now 🍔
              </button>
            </div>
            <div className="hidden md:block">
              <div className="relative">
                <div className="absolute inset-0 bg-[#E4002B] rounded-full blur-3xl opacity-10 scale-150" />
                <img src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80" alt="Burger"
                  className="w-72 h-72 object-cover rounded-full border-4 border-[#2A2A2A] shadow-2xl relative z-10 hover:scale-105 transition-transform duration-500" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="sticky top-16 z-40 bg-[#0D0D0D] border-b border-[#2A2A2A]">
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto py-2">
          {['menu', 'cart', 'orders'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all ${
                tab === t
                  ? 'bg-[#E4002B] text-white shadow-glow'
                  : 'bg-[#1A1A1A] text-[#888888] hover:text-white border border-[#2A2A2A]'
              }`}>
              {t === 'menu' ? `📋 Menu` : t === 'cart' ? `🛒 Cart (${cartCount})` : `📦 Orders`}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* ── MENU ── */}
        {tab === 'menu' && (
          <div id="menu-section">
            {/* Categories */}
            <div className="flex gap-2 overflow-x-auto pb-4 mb-2">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setCat(c)} className={`cat-pill ${cat === c ? 'active' : ''}`}>
                  <span className="mr-1">{CAT_ICONS[c]}</span>{c}
                  {c !== 'All' && <span className="ml-1 text-[10px] opacity-50">({MENU_DATA.filter(i => i.category === c).length})</span>}
                </button>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map(item => (
                <div key={item.name} className="kfc-card group">
                  <div className="relative overflow-hidden">
                    <img src={item.image} alt={item.name}
                      className="w-full h-40 object-cover menu-img" loading="lazy" />
                    <div className="absolute top-2 right-2 bg-[#E4002B] text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-glow">
                      {item.category}
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-black text-sm text-white leading-tight mb-1">{item.name}</h3>
                    <p className="text-[#555555] text-xs mb-3 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[#E4002B] font-black text-xl">${item.price.toFixed(2)}</span>
                      <button onClick={() => addItem(item)}
                        className="bg-[#E4002B] hover:bg-[#B8001F] text-white text-xs font-black px-4 py-2 rounded-xl transition-all shadow-btn active:scale-95">
                        + ADD
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── CART ── */}
        {tab === 'cart' && (
          <div className="max-w-lg mx-auto">
            <h2 className="text-2xl font-black text-white mb-4">Your Cart 🛒</h2>
            {cart.length === 0 ? (
              <div className="kfc-card text-center py-16">
                <div className="text-6xl mb-4 opacity-30">🛒</div>
                <p className="text-[#555555] font-medium">Your cart is empty</p>
                <button onClick={() => setTab('menu')} className="mt-4 btn-primary px-6 py-2 rounded-xl">Browse Menu</button>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map(item => (
                  <div key={item.name} className="kfc-card p-4 flex items-center gap-4">
                    <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-xl" />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white text-sm">{item.name}</div>
                      <div className="text-[#E4002B] font-black text-sm">${item.price.toFixed(2)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => changeQty(item.name, -1)}
                        className="w-8 h-8 bg-[#1A1A1A] border border-[#2A2A2A] rounded-full font-black text-[#888888] hover:text-white hover:border-[#E4002B] transition-all">−</button>
                      <span className="w-6 text-center font-black text-sm">{item.qty}</span>
                      <button onClick={() => changeQty(item.name, 1)}
                        className="w-8 h-8 bg-[#E4002B] rounded-full font-black text-white hover:bg-[#B8001F] transition-all">+</button>
                    </div>
                    <div className="text-white font-black text-sm w-16 text-right">${(item.price * item.qty).toFixed(2)}</div>
                  </div>
                ))}

                {/* Order type */}
                <div className="kfc-card p-4">
                  <p className="font-bold text-[#888888] text-sm mb-2">Order Type</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[{ v: 'pickup', l: '🚗 Pickup' }, { v: 'dine_in', l: '🍽️ Dine In' }, { v: 'delivery', l: '🏍️ Delivery' }].map(({ v, l }) => (
                      <button key={v} onClick={() => setOrderType(v)}
                        className={`py-2 rounded-xl font-bold text-sm transition-all ${orderType === v ? 'bg-[#E4002B] text-white' : 'bg-[#1A1A1A] text-[#888888] border border-[#2A2A2A]'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment */}
                <div className="kfc-card p-4">
                  <p className="font-bold text-[#888888] text-sm mb-2">Payment</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[{ v: 'cash', l: '💵 Cash' }, { v: 'card', l: '💳 Card' }, { v: 'online', l: '📱 Online' }].map(({ v, l }) => (
                      <button key={v} onClick={() => setPaymentMethod(v)}
                        className={`py-2 rounded-xl font-bold text-sm transition-all ${paymentMethod === v ? 'bg-green-700 text-white' : 'bg-[#1A1A1A] text-[#888888] border border-[#2A2A2A]'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-[#1A1A1A] border border-[#E4002B] rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between text-[#888888] text-sm"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-[#888888] text-sm"><span>Tax (10%)</span><span>${tax.toFixed(2)}</span></div>
                  <div className="flex justify-between text-2xl font-black border-t border-[#2A2A2A] pt-2"><span className="text-white">TOTAL</span><span className="text-[#E4002B]">${total.toFixed(2)}</span></div>
                  <button onClick={handlePlaceOrder}
                    className="w-full btn-primary text-lg py-4 rounded-xl mt-2">
                    Place Order 🍔
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── ORDERS ── */}
        {tab === 'orders' && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">My Orders 📦</h2>
            {orderHistory.length === 0 ? (
              <div className="kfc-card text-center py-16">
                <div className="text-6xl mb-4 opacity-30">📦</div>
                <p className="text-[#555555] font-medium">No orders yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orderHistory.map(order => {
                  const createdAt = order.createdAt && order.createdAt.includes('T') ? new Date(order.createdAt).getTime() : Date.now();
                  const ageMs = Date.now() - createdAt;
                  const canCancel = ageMs < 2 * 60 * 1000 && order.status !== 'cancelled' && order.status !== 'completed';
                  return (
                    <div key={order.id} className="kfc-card p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-black text-[#E4002B] text-sm">{order.id}</div>
                          <div className="text-[#555555] text-xs mt-0.5">{new Date(createdAt).toLocaleString()} · {order.type}</div>
                        </div>
                        <span className={`badge ${STATUS_COLOR[order.status] || 'badge-pending'}`}>
                          {order.status?.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-[#888888] text-sm mb-2">
                        {order.items.map(i => `${i.name} x${i.quantity}`).join(', ')}
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-black text-xl text-white">${order.total.toFixed(2)}</span>
                        {canCancel && (
                          <CancelOrderButton
                            orderId={order.id}
                            remainingSecs={Math.ceil((2 * 60 * 1000 - ageMs) / 1000)}
                            onCancelled={() => handleOrderCancelled(order.id)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
