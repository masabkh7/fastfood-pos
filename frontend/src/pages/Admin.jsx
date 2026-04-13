import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://127.0.0.1:3001/api';

const CATEGORIES_LIST = ['Burgers', 'Pizza', 'Fries', 'Drinks', 'Combos'];
const INV_CATEGORIES = ['All', 'Proteins', 'Dairy', 'Dry Goods', 'Beverages', 'Packaging', 'Condiments', 'Produce'];

export default function Admin() {
  const navigate = useNavigate();
  const [isAuth, setIsAuth] = useState(() => localStorage.getItem('ff_isAdmin') === 'true');
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState('all');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // ── Menu state ──────────────────────────────────────
  const [menuItems, setMenuItems] = useState([]);
  const [menuCategory, setMenuCategory] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [menuForm, setMenuForm] = useState({ name: '', category: 'Burgers', price: '', description: '', imageUrl: '', isAvailable: true });
  const [menuSaveStatus, setMenuSaveStatus] = useState('');

  // ── Inventory state ─────────────────────────────────
  const [inventory, setInventory] = useState([]);
  const [invCategory, setInvCategory] = useState('All');
  const [invForm, setInvForm] = useState({ name: '', category: 'Proteins', unit: 'kg', currentStock: '', lowStockThreshold: '', purchasePrice: '', supplier: '', notes: '' });
  const [editInv, setEditInv] = useState(null);
  const [showInvModal, setShowInvModal] = useState(false);
  const [invSaveStatus, setInvSaveStatus] = useState('');
  const [invDeleteConfirm, setInvDeleteConfirm] = useState(null);
  const [invAdjusting, setInvAdjusting] = useState(null); // { id, delta }

  // ── Auth ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok && data.user?.role === 'admin') {
        localStorage.setItem('ff_isAdmin', 'true');
        setIsAuth(true);
      } else {
        setLoginError(data.error || 'Invalid admin credentials');
      }
    } catch {
      setLoginError('Connection error — is the server running?');
    }
  };

  if (!isAuth) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="bg-[#E4002B] rounded-full w-16 h-16 flex items-center justify-center text-3xl mx-auto mb-4 shadow-glow">🍗</div>
            <h1 className="text-2xl font-black">Admin Login</h1>
            <p className="text-[#660000] text-sm mt-1">FastFood POS — Admin Panel</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#660000] mb-2 uppercase tracking-wider">Email</label>
              <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)}
                placeholder="admin@fastfood.com"
                className="w-full bg-[#0A0A0A] border border-[#1E0000] rounded-xl px-4 py-3 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none transition-colors"
                required />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#660000] mb-2 uppercase tracking-wider">Password</label>
              <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0A0A0A] border border-[#1E0000] rounded-xl px-4 py-3 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none transition-colors"
                required />
            </div>
            {loginError && (
              <div className="bg-[#E4002B]/10 border border-[#E4002B] rounded-xl px-4 py-2 text-[#E4002B] text-sm font-medium">
                {loginError}
              </div>
            )}
            <button type="submit" className="w-full bg-[#E4002B] hover:bg-[#FF1133] text-white font-black py-3 rounded-xl transition-colors shadow-glow">
              LOGIN
            </button>
          </form>
          <div className="mt-6 text-center">
            <button onClick={() => navigate('/')} className="text-[#440000] hover:text-white text-sm transition-colors">
              ← Back to Customer App
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Authenticated Admin ───────────────────────────────────────────────────
  const fetchOrders = async () => {
    try {
      const url = `${API}/orders?date=${dateFilter}${statusFilter !== 'all' ? `&status=${statusFilter}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch { setOrders([]); }
  };

  const fetchMenuItems = async () => {
    try {
      const res = await fetch(`${API}/menu`);
      const data = await res.json();
      setMenuItems(Array.isArray(data) ? data : []);
    } catch { setMenuItems([]); }
  };

  const fetchInventory = async () => {
    try {
      const res = await fetch(`${API}/inventory`);
      const data = await res.json();
      setInventory(Array.isArray(data) ? data : []);
    } catch { setInventory([]); }
  };

  useEffect(() => { fetchOrders(); }, [dateFilter, statusFilter]);
  useEffect(() => { fetchMenuItems(); }, []);
  useEffect(() => { fetchInventory(); }, []);

  const updateStatus = async (id, status) => {
    await fetch(`${API}/orders/${id}/status`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchOrders();
  };

  const reprintReceipt = async (id) => {
    try { await fetch(`${API}/orders/${id}/reprint`, { method: 'POST' }); } catch {}
  };

  // ── Menu CRUD ─────────────────────────────────────────────────────────────
  const openAddModal = () => {
    setMenuForm({ name: '', category: 'Burgers', price: '', description: '', imageUrl: '', isAvailable: true });
    setEditItem(null);
    setShowAddModal(true);
    setMenuSaveStatus('');
  };

  const openEditModal = (item) => {
    setMenuForm({ name: item.name, category: item.category, price: String(item.price), description: item.description || '', imageUrl: item.imageUrl || '', isAvailable: !!item.isAvailable });
    setEditItem(item);
    setShowAddModal(true);
    setMenuSaveStatus('');
  };

  const saveMenuItem = async (e) => {
    e.preventDefault();
    setMenuSaveStatus('saving');
    try {
      const url = editItem ? `${API}/menu/${editItem.id}` : `${API}/menu`;
      const method = editItem ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(menuForm),
      });
      if (res.ok) {
        setMenuSaveStatus('saved');
        setTimeout(() => { setShowAddModal(false); setMenuSaveStatus(''); fetchMenuItems(); }, 800);
      } else {
        const data = await res.json();
        setMenuSaveStatus(data.error || 'Failed to save');
      }
    } catch { setMenuSaveStatus('Error saving item'); }
  };

  const deleteMenuItem = async (id) => {
    try {
      await fetch(`${API}/menu/${id}`, { method: 'DELETE' });
      setDeleteConfirm(null);
      fetchMenuItems();
    } catch {}
  };

  // ── Inventory CRUD ──────────────────────────────────
  const openInvAdd = () => {
    setInvForm({ name: '', category: 'Proteins', unit: 'kg', currentStock: '', lowStockThreshold: '', purchasePrice: '', supplier: '', notes: '' });
    setEditInv(null);
    setShowInvModal(true);
    setInvSaveStatus('');
  };

  const openInvEdit = (item) => {
    setInvForm({
      name: item.name, category: item.category,
      unit: item.unit || 'pcs',
      currentStock: String(item.currentStock || 0),
      lowStockThreshold: String(item.lowStockThreshold || 0),
      purchasePrice: String(item.purchasePrice || 0),
      supplier: item.supplier || '',
      notes: item.notes || '',
    });
    setEditInv(item);
    setShowInvModal(true);
    setInvSaveStatus('');
  };

  const saveInvItem = async (e) => {
    e.preventDefault();
    setInvSaveStatus('saving');
    try {
      const url = editInv ? `${API}/inventory/${editInv.id}` : `${API}/inventory`;
      const method = editInv ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invForm),
      });
      if (res.ok) {
        setInvSaveStatus('saved');
        setTimeout(() => { setShowInvModal(false); setInvSaveStatus(''); fetchInventory(); }, 800);
      } else {
        const data = await res.json();
        setInvSaveStatus(data.error || 'Failed to save');
      }
    } catch { setInvSaveStatus('Error saving item'); }
  };

  const deleteInvItem = async (id) => {
    try {
      await fetch(`${API}/inventory/${id}`, { method: 'DELETE' });
      setInvDeleteConfirm(null);
      fetchInventory();
    } catch {}
  };

  const adjustStock = async (id, delta) => {
    setInvAdjusting(id);
    try {
      await fetch(`${API}/inventory/${id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });
      fetchInventory();
    } catch {}
    setInvAdjusting(null);
  };

  const filteredMenu = menuCategory === 'All' ? menuItems : menuItems.filter(i => i.category === menuCategory);

  const STATUS_COLORS = {
    pending: 'badge-pending', preparing: 'badge-preparing',
    ready: 'badge-ready', completed: 'badge-completed',
    cancelled: 'badge-cancelled', refunded: 'badge-cancelled',
  };
  const NEXT_STATUS = { pending: 'preparing', preparing: 'ready', ready: 'completed' };

  const totalSales = orders.reduce((s, o) => s + (o.total || 0), 0);
  const totalOrders = orders.length;
  const pendingCount = orders.filter(o => o.status === 'pending' || o.status === 'preparing').length;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="bg-black border-b border-[#1E0000] px-4 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">Admin Panel</h1>
            <p className="text-[#660000] text-sm mt-1">Manage orders, menu & reports</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl px-5 py-3 text-center">
              <div className="text-[#660000] text-xs font-medium">Revenue</div>
              <div className="text-xl font-black text-[#E4002B]">Rs. {totalSales.toFixed(0)}</div>
            </div>
            <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl px-5 py-3 text-center">
              <div className="text-[#660000] text-xs font-medium">Orders</div>
              <div className="text-xl font-black text-white">{totalOrders}</div>
            </div>
            {pendingCount > 0 && (
              <div className="bg-[#E4002B] rounded-2xl px-5 py-3 text-center glow-red">
                <div className="text-white/70 text-xs font-medium">Active</div>
                <div className="text-xl font-black text-white">{pendingCount}</div>
              </div>
            )}
            {(() => {
              const low = inventory.filter(i => i.currentStock <= i.lowStockThreshold && i.lowStockThreshold > 0);
              return low.length > 0 ? (
                <div className="bg-[#2A0800] border border-[#FF6600] rounded-2xl px-4 py-3 text-center">
                  <div className="text-[#FF6600] text-xs font-medium">⚠️ Low Stock</div>
                  <div className="text-xl font-black text-[#FF6600]">{low.length}</div>
                </div>
              ) : null;
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Tab nav */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {['orders', 'menu', 'inventory', 'reports'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-6 py-2.5 rounded-full font-bold text-sm transition-all ${
                tab === t
                  ? 'bg-[#E4002B] text-white shadow-glow'
                  : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000] hover:text-white'
              }`}>
              {t === 'orders' ? '📋 Orders' : t === 'menu' ? '🍗 Menu' : t === 'inventory' ? '📦 Inventory' : '📊 Reports'}
            </button>
          ))}
        </div>

        {/* ── ORDERS ── */}
        {tab === 'orders' && (
          <div>
            <div className="flex flex-wrap gap-3 mb-4">
              <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
                className="kfc-input text-sm" />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="kfc-input text-sm">
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="preparing">Preparing</option>
                <option value="ready">Ready</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <button onClick={fetchOrders} className="btn-primary px-4 py-2 text-sm rounded-xl">🔄 Refresh</button>
              <div className="ml-auto flex items-center gap-4 text-sm">
                <span className="text-[#660000]">{totalOrders} orders</span>
                <span className="font-black text-[#E4002B]">Rs. {totalSales.toFixed(0)}</span>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="kfc-card text-center py-16">
                <div className="text-5xl mb-3 opacity-20">📋</div>
                <p className="text-[#660000] font-medium">No orders found</p>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {orders.map(order => (
                  <div key={order.id} className="kfc-card overflow-hidden">
                    <div className="bg-[#0A0A0A] px-4 py-2 flex justify-between items-center border-b border-[#1E0000]">
                      <span className="font-black text-[#E4002B] text-sm">{order.id}</span>
                      <span className={`badge ${STATUS_COLORS[order.status] || 'badge-pending'}`}>
                        {order.status?.toUpperCase()}
                      </span>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="text-xs text-[#440000]">
                        {order.customerName} · {order.type} · {new Date(order.createdAt).toLocaleTimeString()}
                      </div>
                      <div className="text-sm text-[#660000]">
                        {order.items?.map(i => `${i.name} x${i.quantity}`).join(', ')}
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-[#1E0000]">
                        <span className="text-[#E4002B] font-black text-lg">Rs. {(order.total || 0).toFixed(0)}</span>
                        <div className="flex gap-1">
                          {NEXT_STATUS[order.status] && (
                            <button onClick={() => updateStatus(order.id, NEXT_STATUS[order.status])}
                              className="bg-[#E4002B] text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-[#FF1133] transition-all">
                              → {NEXT_STATUS[order.status]}
                            </button>
                          )}
                          <button onClick={() => reprintReceipt(order.id)}
                            className="bg-[#0A0A0A] border border-[#1E0000] text-[#660000] text-xs font-bold px-3 py-1.5 rounded-lg hover:border-[#E4002B] transition-all">
                            🖨️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MENU MANAGEMENT ── */}
        {tab === 'menu' && (
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <div className="flex gap-2 flex-wrap">
                {['All', ...CATEGORIES_LIST].map(cat => (
                  <button key={cat} onClick={() => setMenuCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      menuCategory === cat ? 'bg-[#E4002B] text-white' : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000] hover:text-white'
                    }`}>
                    {cat}
                  </button>
                ))}
              </div>
              <button onClick={openAddModal} className="ml-auto btn-primary px-4 py-2 text-sm rounded-xl">
                + Add Item
              </button>
            </div>

            {filteredMenu.length === 0 ? (
              <div className="kfc-card text-center py-16">
                <div className="text-5xl mb-3 opacity-20">🍗</div>
                <p className="text-[#660000] font-medium">No menu items</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredMenu.map(item => (
                  <div key={item.id} className="kfc-card overflow-hidden flex flex-col">
                    {item.imageUrl && (
                      <div className="h-32 overflow-hidden">
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" onError={e => e.target.style.display = 'none'} />
                      </div>
                    )}
                    <div className="p-4 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3 className="font-black text-white text-sm">{item.name}</h3>
                          <span className="text-[#660000] text-xs">{item.category}</span>
                        </div>
                        <span className="text-[#E4002B] font-black text-lg">${parseFloat(item.price).toFixed(2)}</span>
                      </div>
                      {item.description && (
                        <p className="text-[#440000] text-xs mt-1 line-clamp-2">{item.description}</p>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.isAvailable ? 'bg-[#002A10] text-[#44FF99]' : 'bg-[#2A0000] text-[#FF4444]'}`}>
                          {item.isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}
                        </span>
                        <div className="flex gap-1">
                          <button onClick={() => openEditModal(item)} className="text-[#660000] hover:text-white text-xs font-bold px-2 py-1 rounded-lg hover:bg-[#1E0000] transition-all">✏️</button>
                          <button onClick={() => setDeleteConfirm(item.id)} className="text-[#660000] hover:text-red-500 text-xs font-bold px-2 py-1 rounded-lg hover:bg-[#2A0000] transition-all">🗑️</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── INVENTORY ── */}
        {tab === 'inventory' && (() => {
          const filteredInv = invCategory === 'All' ? inventory : inventory.filter(i => i.category === invCategory);
          const lowStock = inventory.filter(i => i.currentStock <= i.lowStockThreshold && i.lowStockThreshold > 0);

          return (
            <div>
              {/* Low stock alert banner */}
              {lowStock.length > 0 && (
                <div className="bg-[#FF6600]/10 border border-[#FF6600] rounded-xl px-4 py-3 mb-6 flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <div className="font-black text-[#FF6600] text-sm">{lowStock.length} item{lowStock.length > 1 ? 's' : ''} low on stock</div>
                    <div className="text-[#660000] text-xs">{lowStock.map(i => i.name).join(', ')}</div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="flex gap-2 flex-wrap">
                  {INV_CATEGORIES.map(cat => (
                    <button key={cat} onClick={() => setInvCategory(cat)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                        invCategory === cat ? 'bg-[#E4002B] text-white' : 'bg-[#0A0A0A] text-[#660000] border border-[#1E0000] hover:text-white'
                      }`}>
                      {cat}
                    </button>
                  ))}
                </div>
                <button onClick={openInvAdd} className="ml-auto btn-primary px-4 py-2 text-sm rounded-xl">
                  + Add Item
                </button>
              </div>

              {filteredInv.length === 0 ? (
                <div className="kfc-card text-center py-16">
                  <div className="text-5xl mb-3 opacity-20">📦</div>
                  <p className="text-[#660000] font-medium">No inventory items</p>
                  <button onClick={openInvAdd} className="mt-4 btn-primary px-6 py-2 rounded-xl text-sm">+ Add First Item</button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredInv.map(item => {
                    const isLow = item.lowStockThreshold > 0 && item.currentStock <= item.lowStockThreshold;
                    const isOut = item.currentStock <= 0;
                    const stockColor = isOut ? 'text-[#FF4444]' : isLow ? 'text-[#FF6600]' : 'text-[#44FF99]';
                    const stockBg = isOut ? 'bg-[#2A0000]' : isLow ? 'bg-[#2A0800]' : 'bg-[#002A10]';

                    return (
                      <div key={item.id} className="kfc-card p-4 flex flex-col gap-3">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-black text-white text-sm">{item.name}</h3>
                            <span className="text-[#660000] text-xs">{item.category}</span>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => openInvEdit(item)}
                              className="text-[#660000] hover:text-white text-xs font-bold px-2 py-1 rounded-lg hover:bg-[#1E0000] transition-all">✏️</button>
                            <button onClick={() => setInvDeleteConfirm(item.id)}
                              className="text-[#660000] hover:text-red-500 text-xs font-bold px-2 py-1 rounded-lg hover:bg-[#2A0000] transition-all">🗑️</button>
                          </div>
                        </div>

                        {/* Stock level */}
                        <div className={`flex items-center justify-between px-3 py-2 rounded-xl ${stockBg}`}>
                          <div>
                            <div className={`font-black text-xl ${stockColor}`}>
                              {item.currentStock} <span className="text-xs font-normal text-[#660000]">{item.unit}</span>
                            </div>
                            {item.lowStockThreshold > 0 && (
                              <div className="text-[#440000] text-xs">Min: {item.lowStockThreshold} {item.unit}</div>
                            )}
                          </div>
                          {/* Quick adjust */}
                          <div className="flex items-center gap-1">
                            <button onClick={() => adjustStock(item.id, -1)}
                              disabled={invAdjusting === item.id || item.currentStock <= 0}
                              className="w-7 h-7 bg-[#0A0A0A] border border-[#1E0000] rounded-full font-black text-[#660000] text-sm hover:border-[#FF4444] hover:text-[#FF4444] disabled:opacity-30 transition-all">−</button>
                            <button onClick={() => adjustStock(item.id, 1)}
                              disabled={invAdjusting === item.id}
                              className="w-7 h-7 bg-[#E4002B] rounded-full font-black text-white text-sm hover:bg-[#FF1133] disabled:opacity-30 transition-all">+</button>
                          </div>
                        </div>

                        {/* Details */}
                        {item.purchasePrice > 0 && (
                          <div className="text-[#440000] text-xs">
                            <span className="text-[#660000]">Cost:</span> Rs. {parseFloat(item.purchasePrice).toFixed(0)}/{item.unit}
                          </div>
                        )}
                        {item.supplier && (
                          <div className="text-[#440000] text-xs truncate">
                            <span className="text-[#660000]">Supplier:</span> {item.supplier}
                          </div>
                        )}
                        {item.notes && (
                          <div className="text-[#330000] text-xs italic line-clamp-2">{item.notes}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* ── REPORTS ── */}
        {tab === 'reports' && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="kfc-card p-6 text-center">
              <div className="text-3xl mb-2">📋</div>
              <div className="text-4xl font-black text-white">{totalOrders}</div>
              <div className="text-[#660000] text-sm font-medium">Total Orders</div>
            </div>
            <div className="kfc-card p-6 text-center">
              <div className="text-3xl mb-2">💰</div>
              <div className="text-4xl font-black text-[#E4002B]">Rs. {totalSales.toFixed(0)}</div>
              <div className="text-[#660000] text-sm font-medium">Total Sales</div>
            </div>
            <div className="kfc-card p-6 text-center">
              <div className="text-3xl mb-2">🍗</div>
              <div className="text-4xl font-black text-white">{orders.reduce((s, o) => s + (o.items?.length || 0), 0)}</div>
              <div className="text-[#660000] text-sm font-medium">Items Sold</div>
            </div>
          </div>
        )}
      </div>

      {/* ── ADD/EDIT MODAL ── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}>
          <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black">{editItem ? 'Edit Item' : 'Add New Item'}</h2>
              <button onClick={() => setShowAddModal(false)} className="text-[#660000] hover:text-white text-2xl">&times;</button>
            </div>
            <form onSubmit={saveMenuItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Name *</label>
                <input type="text" value={menuForm.name} onChange={e => setMenuForm({ ...menuForm, name: e.target.value })} required
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="e.g. Classic Beef Burger" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Category *</label>
                  <select value={menuForm.category} onChange={e => setMenuForm({ ...menuForm, category: e.target.value })}
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white focus:border-[#E4002B] focus:outline-none">
                    {CATEGORIES_LIST.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Price *</label>
                  <input type="number" step="0.01" min="0" value={menuForm.price} onChange={e => setMenuForm({ ...menuForm, price: e.target.value })} required
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="0.00" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Image URL</label>
                <input type="text" value={menuForm.imageUrl} onChange={e => setMenuForm({ ...menuForm, imageUrl: e.target.value })}
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="https://..." />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Description</label>
                <textarea value={menuForm.description} onChange={e => setMenuForm({ ...menuForm, description: e.target.value })} rows={2}
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none resize-none" placeholder="Short description..." />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isAvailable" checked={menuForm.isAvailable} onChange={e => setMenuForm({ ...menuForm, isAvailable: e.target.checked })}
                  className="w-4 h-4 accent-[#E4002B]" />
                <label htmlFor="isAvailable" className="text-sm text-[#660000]">Available for ordering</label>
              </div>
              {menuSaveStatus === 'saving' && <p className="text-[#E4002B] text-sm font-medium">Saving...</p>}
              {menuSaveStatus === 'saved' && <p className="text-green-500 text-sm font-medium">✓ Saved!</p>}
              {menuSaveStatus && menuSaveStatus !== 'saving' && menuSaveStatus !== 'saved' && (
                <p className="text-red-500 text-sm font-medium">{menuSaveStatus}</p>
              )}
              <button type="submit" className="w-full btn-primary py-3">{editItem ? 'Update Item' : 'Add Item'}</button>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRM ── */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-4">🗑️</div>
            <h3 className="text-xl font-black mb-2">Delete Item?</h3>
            <p className="text-[#660000] text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 bg-[#0A0A0A] border border-[#1E0000] text-white font-bold py-3 rounded-xl hover:bg-[#1E0000]">Cancel</button>
              <button onClick={() => deleteMenuItem(deleteConfirm)} className="flex-1 bg-red-700 hover:bg-red-600 text-white font-black py-3 rounded-xl">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── INVENTORY ADD/EDIT MODAL ── */}
      {showInvModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && setShowInvModal(false)}>
          <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black">{editInv ? 'Edit Inventory Item' : 'Add Inventory Item'}</h2>
              <button onClick={() => setShowInvModal(false)} className="text-[#660000] hover:text-white text-2xl">&times;</button>
            </div>
            <form onSubmit={saveInvItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Name *</label>
                <input type="text" value={invForm.name} onChange={e => setInvForm({ ...invForm, name: e.target.value })} required
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="e.g. Chicken Breast" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Category *</label>
                  <select value={invForm.category} onChange={e => setInvForm({ ...invForm, category: e.target.value })}
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white focus:border-[#E4002B] focus:outline-none">
                    {INV_CATEGORIES.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Unit</label>
                  <select value={invForm.unit} onChange={e => setInvForm({ ...invForm, unit: e.target.value })}
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white focus:border-[#E4002B] focus:outline-none">
                    {['pcs', 'kg', 'g', 'liter', 'ml', 'pack', 'box', 'dozen'].map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Current Stock</label>
                  <input type="number" step="0.01" min="0" value={invForm.currentStock} onChange={e => setInvForm({ ...invForm, currentStock: e.target.value })}
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="0" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Low Stock Alert</label>
                  <input type="number" step="0.01" min="0" value={invForm.lowStockThreshold} onChange={e => setInvForm({ ...invForm, lowStockThreshold: e.target.value })}
                    className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="0 = no alert" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Purchase Price (per unit)</label>
                <input type="number" step="0.01" min="0" value={invForm.purchasePrice} onChange={e => setInvForm({ ...invForm, purchasePrice: e.target.value })}
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="Rs. 0.00" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Supplier</label>
                <input type="text" value={invForm.supplier} onChange={e => setInvForm({ ...invForm, supplier: e.target.value })}
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none" placeholder="Supplier name" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#660000] mb-1 uppercase">Notes</label>
                <textarea value={invForm.notes} onChange={e => setInvForm({ ...invForm, notes: e.target.value })} rows={2}
                  className="w-full bg-black border border-[#1E0000] rounded-xl px-4 py-2.5 text-white placeholder-[#330000] focus:border-[#E4002B] focus:outline-none resize-none" placeholder="Any additional notes..." />
              </div>
              {invSaveStatus === 'saving' && <p className="text-[#E4002B] text-sm font-medium">Saving...</p>}
              {invSaveStatus === 'saved' && <p className="text-green-500 text-sm font-medium">✓ Saved!</p>}
              {invSaveStatus && invSaveStatus !== 'saving' && invSaveStatus !== 'saved' && (
                <p className="text-red-500 text-sm font-medium">{invSaveStatus}</p>
              )}
              <button type="submit" className="w-full btn-primary py-3">{editInv ? 'Update Item' : 'Add Item'}</button>
            </form>
          </div>
        </div>
      )}

      {/* ── INVENTORY DELETE CONFIRM ── */}
      {invDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-4">🗑️</div>
            <h3 className="text-xl font-black mb-2">Delete Inventory Item?</h3>
            <p className="text-[#660000] text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setInvDeleteConfirm(null)} className="flex-1 bg-[#0A0A0A] border border-[#1E0000] text-white font-bold py-3 rounded-xl hover:bg-[#1E0000]">Cancel</button>
              <button onClick={() => deleteInvItem(invDeleteConfirm)} className="flex-1 bg-red-700 hover:bg-red-600 text-white font-black py-3 rounded-xl">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}