import React, { useState } from 'react';

const MENU_DATA = [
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
const CATEGORIES = ['All', 'Burgers', 'Pizza', 'Fries', 'Drinks', 'Combos'];
const TAX_RATE = 0.10;

let counter = parseInt(localStorage.getItem('ff_order_counter') || '0');
function nextId() { counter++; localStorage.setItem('ff_order_counter', String(counter)); const t = new Date().toISOString().slice(0, 10).replace(/-/g, ''); return `ORD-${t}-${String(counter).padStart(4, '0')}`; }

export default function POS() {
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [splitCount, setSplitCount] = useState(1);
  const [orderId, setOrderId] = useState(() => nextId());
  const [showReceipt, setShowReceipt] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [printing, setPrinting] = useState(false);

  const filtered = category === 'All' ? MENU_DATA : MENU_DATA.filter(i => i.category === category);

  const addItem = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.name === item.name);
      if (existing) return prev.map(i => i.name === item.name ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const changeQty = (name, delta) => {
    setCart(prev => {
      const updated = prev.map(i => i.name === name ? { ...i, qty: Math.max(0, i.qty + delta) } : i);
      return updated.filter(i => i.qty > 0);
    });
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountAmount = discountValue
    ? discountType === 'percent' ? subtotal * (parseFloat(discountValue) / 100) : parseFloat(discountValue)
    : 0;
  const afterDiscount = subtotal - discountAmount;
  const tax = afterDiscount * TAX_RATE;
  const total = afterDiscount + tax;
  const splitTotal = total / splitCount;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setPrinting(true);
    const id = orderId;
    const order = {
      id, customerName: 'POS Order', type: 'pickup',
      items: cart.map(i => ({ name: i.name, price: i.price, quantity: i.qty })),
      subtotal, tax, discount: discountAmount, total, paymentMethod, splitCount
    };
    try {
      const res = await fetch('http://127.0.0.1:3001/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      if (res.status === 201) {
        const saved = await res.json();
        setOrderId(saved.id);
      } else {
        const newId = nextId();
        order.id = newId;
        const retry = await fetch('http://127.0.0.1:3001/api/orders', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(order)
        });
        if (retry.ok) { const saved = await retry.json(); setOrderId(saved.id); }
      }
    } catch {}
    setPrinting(false);
    setCheckedOut(true);
    setShowReceipt(true);
  };

  const handleNewOrder = () => {
    setShowReceipt(false);
    setCheckedOut(false);
    setOrderId(nextId());
    setCart([]);
    setDiscountValue('');
    setSplitCount(1);
  };

  if (showReceipt) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div id="receipt" className="bg-[#0A0A0A] border border-[#1E0000] w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl">
          <div className="bg-[#E4002B] text-white p-6 text-center">
            <div className="text-3xl mb-1">🍗</div>
            <div className="font-black text-xl">FASTFOOD POS</div>
            <div className="text-white/70 text-xs mt-1">Eat Fresh, Eat Fast!</div>
          </div>
          <div className="p-6 space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs text-[#440000]">
              <div><span className="text-[#660000] font-bold">Order ID:</span><br />{orderId}</div>
              <div className="text-right"><span className="text-[#660000] font-bold">Date:</span><br />{new Date().toLocaleDateString()}</div>
            </div>
            <div className="border-t border-dashed border-[#1E0000] pt-3 space-y-1">
              {cart.map(item => (
                <div key={item.name} className="flex justify-between text-sm">
                  <span className="text-[#660000]">{item.qty} × {item.name}</span>
                  <span className="font-medium text-white">${(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed border-[#1E0000] pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-[#440000]"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              {discountAmount > 0 && <div className="flex justify-between text-green-500"><span>Discount</span><span>-${discountAmount.toFixed(2)}</span></div>}
              <div className="flex justify-between text-[#440000]"><span>Tax (10%)</span><span>${tax.toFixed(2)}</span></div>
              <div className="flex justify-between text-2xl font-black border-t border-[#1E0000] pt-2"><span className="text-white">TOTAL</span><span className="text-[#E4002B]">${total.toFixed(2)}</span></div>
              {splitCount > 1 && <div className="text-center text-[#E4002B] font-black text-xs bg-[#E4002B]/10 rounded-lg py-1">Split ×{splitCount} = ${splitTotal.toFixed(2)} each</div>}
            </div>
            <div className="text-center text-xs text-[#440000] pt-2">Thank you for your order! 🍔</div>
          </div>
          <div className="flex gap-2 p-4 bg-[#050505] border-t border-[#1E0000]">
            <button onClick={handleNewOrder}
              className="flex-1 bg-[#0A0A0A] border border-[#1E0000] text-white font-bold py-3 rounded-xl hover:bg-[#111111] transition-all">
              New Order
            </button>
            <button onClick={() => window.print()}
              className="flex-1 btn-primary py-3 rounded-xl">
              🖨️ Print
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Category bar */}
      <div className="bg-black border-b border-[#1E0000] px-4 py-2 flex gap-2 overflow-x-auto">
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-5 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all ${
              category === cat
                ? 'bg-[#E4002B] text-white shadow-glow'
                : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000] hover:text-white hover:border-[#E4002B]'
            }`}>
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Menu grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 gap-3">
            {filtered.map(item => (
              <div key={item.name} onClick={() => addItem(item)}
                className="pos-item">
                <img src={item.image} alt={item.name}
                  className="w-full h-24 object-cover" loading="lazy" />
                <div className="p-2">
                  <div className="text-xs font-bold text-white leading-tight mb-1 truncate">{item.name}</div>
                  <div className="text-[#E4002B] font-black text-sm">${item.price.toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart sidebar */}
        <div className="pos-cart w-80 flex flex-col">
          {/* Header */}
          <div className="bg-[#E4002B] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-white/60">Order ID</div>
              <div className="font-black font-mono text-sm">{orderId}</div>
            </div>
            <button onClick={() => setCart([])}
              className="bg-white/20 hover:bg-white/30 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-all">
              CLEAR
            </button>
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
            {cart.length === 0 ? (
              <div className="text-center text-[#220000] text-sm mt-12">
                <div className="text-4xl mb-2">🍗</div>
                <p>Tap items to add</p>
              </div>
            ) : cart.map(item => (
              <div key={item.name} className="flex items-center gap-2 bg-[#0A0A0A] border border-[#1E0000] rounded-xl p-2">
                <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded-lg" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-white truncate">{item.name}</div>
                  <div className="text-[#E4002B] text-xs font-medium">${item.price.toFixed(2)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => changeQty(item.name, -1)}
                    className="w-7 h-7 bg-[#0A0A0A] border border-[#1E0000] rounded-full font-black text-[#660000] text-sm hover:border-[#E4002B]">−</button>
                  <span className="w-5 text-center font-black text-sm">{item.qty}</span>
                  <button onClick={() => changeQty(item.name, 1)}
                    className="w-7 h-7 bg-[#E4002B] rounded-full font-black text-white text-sm hover:bg-[#FF1133]">+</button>
                </div>
                <div className="text-xs font-black text-white w-14 text-right">${(item.price * item.qty).toFixed(2)}</div>
              </div>
            ))}
          </div>

          {/* Totals + checkout */}
          <div className="border-t border-[#1E0000] px-3 py-3 space-y-2">
            {/* Discount */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[#440000] w-12 font-medium">Disc:</span>
              <button onClick={() => { setDiscountType('percent'); setDiscountValue(''); }}
                className={`flex-1 py-1 rounded font-bold ${discountType === 'percent' ? 'bg-[#E4002B] text-white' : 'bg-[#0A0A0A] text-[#660000]'}`}>%</button>
              <button onClick={() => { setDiscountType('fixed'); setDiscountValue(''); }}
                className={`flex-1 py-1 rounded font-bold ${discountType === 'fixed' ? 'bg-[#E4002B] text-white' : 'bg-[#0A0A0A] text-[#660000]'}`}>$</button>
              <input type="number" min="0" value={discountValue} onChange={e => setDiscountValue(e.target.value)}
                placeholder="0" className="w-16 px-2 py-1 bg-[#0A0A0A] border border-[#1E0000] rounded text-right text-sm text-white" />
            </div>

            {/* Totals */}
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#440000]"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              {discountAmount > 0 && <div className="flex justify-between text-green-500"><span>Discount</span><span>-${discountAmount.toFixed(2)}</span></div>}
              <div className="flex justify-between text-[#440000]"><span>Tax (10%)</span><span>${tax.toFixed(2)}</span></div>
              <div className="flex justify-between text-xl font-black border-t border-[#1E0000] pt-2"><span className="text-white">TOTAL</span><span className="text-[#E4002B]">${total.toFixed(2)}</span></div>
              {splitCount > 1 && <div className="text-center text-[#E4002B] font-black text-xs bg-[#E4002B]/10 rounded-lg py-1">Split ×{splitCount} = ${splitTotal.toFixed(2)}</div>}
            </div>

            {/* Split */}
            <div className="grid grid-cols-3 gap-1">
              {[1, 2, 3].map(n => (
                <button key={n} onClick={() => setSplitCount(n)}
                  className={`py-1.5 rounded-lg font-black text-xs transition-all ${splitCount === n ? 'bg-[#E4002B] text-white' : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000]'}`}>
                  Split ×{n}
                </button>
              ))}
            </div>

            {/* Payment */}
            <div className="grid grid-cols-3 gap-1">
              {[{ v: 'cash', l: '💵' }, { v: 'card', l: '💳' }, { v: 'online', l: '📱' }].map(({ v, l }) => (
                <button key={v} onClick={() => setPaymentMethod(v)}
                  className={`py-2 rounded-xl font-bold text-sm transition-all ${paymentMethod === v ? 'bg-green-800 text-white shadow' : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000]'}`}>
                  {l}
                </button>
              ))}
            </div>

            {/* Checkout */}
            <button onClick={handleCheckout} disabled={cart.length === 0 || printing}
              className="w-full bg-[#E4002B] hover:bg-[#FF1133] disabled:bg-[#1A0000] disabled:cursor-not-allowed text-white py-3 rounded-xl font-black text-base transition-all shadow-btn flex items-center justify-center gap-2">
              {printing ? (
                <><span className="animate-spin">⚙️</span> PRINTING...</>
              ) : cart.length === 0 ? (
                'ADD ITEMS'
              ) : (
                <>🖨️ PRINT & CHECKOUT ${total.toFixed(2)}</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
