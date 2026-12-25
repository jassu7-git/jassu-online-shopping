import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  Boxes,
  FolderTree,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'
import { formatDate, formatINR, getStatusBadgeClass } from '../utils/format'

const PIE_COLORS = ['#2563eb', '#f59e0b', '#059669', '#ea580c', '#6366f1', '#e11d48', '#0d9488']

const EMPTY_PRODUCT = {
  product_code: '',
  name: '',
  description: '',
  category: '',
  brand: '',
  original_price: '',
  discount_percentage: '10',
  stock: '20',
  available_sizes: '',
  available_colors: '',
  is_trending: false,
  is_best_seller: false,
  is_new_arrival: true,
  is_recommended: false,
  is_todays_deal: false,
  is_active: true,
}

export default function AdminDashboardPage() {
  const { addToast, fetchCategories } = useStore()
  const [section, setSection] = useState('overview')

  const [stats, setStats] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [coupons, setCoupons] = useState([])
  const [returns, setReturns] = useState([])

  // Modals / forms
  const [showProdModal, setShowProdModal] = useState(false)
  const [editingProd, setEditingProd] = useState(null)
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT)
  const [imageUploadFile, setImageUploadFile] = useState(null)

  const [newCatName, setNewCatName] = useState('')
  const [newCatDesc, setNewCatDesc] = useState('')
  const [newBrandName, setNewBrandName] = useState('')
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '15',
    min_order_amount: '999',
    max_discount_amount: '1000',
  })

  const loadAll = useCallback(async () => {
    try {
      const [stRes, prRes, caRes, brRes, orRes, cuRes, cpRes, rtRes] = await Promise.all([
        api.get('/admin/dashboard/'),
        api.get('/products/', { params: { include_inactive: 'true', sort: 'newest', page_size: 100 } }),
        api.get('/categories/'),
        api.get('/brands/'),
        api.get('/admin/orders/'),
        api.get('/auth/admin/customers/'),
        api.get('/admin/coupons/'),
        api.get('/admin/returns/'),
      ])
      setStats(stRes.data)
      setProducts(prRes.data.results || prRes.data || [])
      setCategories(caRes.data || [])
      setBrands(brRes.data || [])
      setOrders(orRes.data.results || orRes.data || [])
      setCustomers(cuRes.data.results || cuRes.data || [])
      setCoupons(cpRes.data || [])
      setReturns(rtRes.data || [])
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load admin data.'), 'error')
    }
  }, [addToast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Product modal handlers
  const openCreateProduct = () => {
    setEditingProd(null)
    setProdForm({
      ...EMPTY_PRODUCT,
      product_code: `JOS-${Math.floor(1000 + Math.random() * 9000)}`,
      category: categories[0]?.id || '',
      brand: brands[0]?.id || '',
    })
    setImageUploadFile(null)
    setShowProdModal(true)
  }

  const openEditProduct = (p) => {
    setEditingProd(p)
    setProdForm({
      product_code: p.product_code,
      name: p.name,
      description: p.description || 'Quality product from Jassu Online Shopping.',
      category: p.category,
      brand: p.brand,
      original_price: p.original_price,
      discount_percentage: p.discount_percentage,
      stock: p.stock,
      available_sizes: (p.available_sizes || []).join(', '),
      available_colors: (p.available_colors || []).join(', '),
      is_trending: p.is_trending,
      is_best_seller: p.is_best_seller,
      is_new_arrival: p.is_new_arrival,
      is_recommended: p.is_recommended,
      is_todays_deal: p.is_todays_deal,
      is_active: p.is_active,
    })
    setImageUploadFile(null)
    setShowProdModal(true)
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    const payload = {
      ...prodForm,
      original_price: Number(prodForm.original_price),
      discount_percentage: Number(prodForm.discount_percentage || 0),
      stock: Number(prodForm.stock || 0),
      available_sizes: prodForm.available_sizes ? prodForm.available_sizes.split(',').map((s) => s.trim()).filter(Boolean) : [],
      available_colors: prodForm.available_colors ? prodForm.available_colors.split(',').map((s) => s.trim()).filter(Boolean) : [],
    }
    try {
      let savedId
      if (editingProd) {
        const res = await api.patch(`/products/${editingProd.id}/`, payload)
        savedId = res.data.id
        addToast('Product updated!')
      } else {
        const res = await api.post('/products/', payload)
        savedId = res.data.id
        addToast('Product created!')
      }
      if (imageUploadFile && savedId) {
        const fd = new FormData()
        fd.append('image', imageUploadFile)
        fd.append('is_primary', 'true')
        await api.post(`/products/${savedId}/upload_image/`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }
      setShowProdModal(false)
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not save product.'), 'error')
    }
  }

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return
    try {
      await api.delete(`/products/${id}/`)
      addToast('Product deleted.', 'info')
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    if (!newCatName.trim()) return
    try {
      await api.post('/categories/', { name: newCatName.trim(), description: newCatDesc.trim(), is_active: true })
      setNewCatName('')
      setNewCatDesc('')
      addToast('Category added!')
      fetchCategories()
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleCreateBrand = async (e) => {
    e.preventDefault()
    if (!newBrandName.trim()) return
    try {
      await api.post('/brands/', { name: newBrandName.trim() })
      setNewBrandName('')
      addToast('Brand added!')
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleOrderStatus = async (orderId, status) => {
    try {
      await api.post(`/admin/orders/${orderId}/update_status/`, { status })
      addToast('Order status updated.')
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleToggleCustomer = async (custId) => {
    try {
      const { data } = await api.post(`/auth/admin/customers/${custId}/toggle_active/`)
      addToast(data.message)
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleCreateCoupon = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/coupons/', {
        ...couponForm,
        discount_value: Number(couponForm.discount_value),
        min_order_amount: Number(couponForm.min_order_amount || 0),
        max_discount_amount: couponForm.max_discount_amount ? Number(couponForm.max_discount_amount) : null,
        is_active: true,
      })
      setCouponForm({ code: '', description: '', discount_type: 'percentage', discount_value: '15', min_order_amount: '999', max_discount_amount: '1000' })
      addToast('Coupon created!')
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm('Delete this coupon?')) return
    await api.delete(`/admin/coupons/${id}/`)
    addToast('Coupon deleted.', 'info')
    loadAll()
  }

  const handleReturnStatus = async (retId, status) => {
    try {
      await api.post(`/admin/returns/${retId}/update_status/`, { status })
      addToast('Return status updated.')
      loadAll()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const navItems = [
    { key: 'overview', label: 'Dashboard & Reports', icon: BarChart3 },
    { key: 'products', label: `Products (${products.length})`, icon: Boxes },
    { key: 'categories', label: 'Categories & Brands', icon: FolderTree },
    { key: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
    { key: 'customers', label: `Customers (${customers.length})`, icon: Users },
    { key: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
    { key: 'returns', label: `Returns (${returns.length})`, icon: RotateCcw },
  ]

  return (
    <div className="container">
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div style={{ padding: '6px 12px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 10 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.05rem', color: '#fff' }}>
              Admin Portal
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Jassu Online Shopping</div>
          </div>
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`admin-nav-btn ${section === key ? 'active' : ''}`}
              onClick={() => setSection(key)}
            >
              <Icon size={17} /> {label}
            </button>
          ))}
        </aside>

        <main style={{ minWidth: 0 }}>
          {/* OVERVIEW & ANALYTICS */}
          {section === 'overview' && stats && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Sales Overview &amp; Analytics</h1>
                  <p style={{ color: '#64748b', fontSize: '0.86rem' }}>Real-time store revenue, inventory &amp; order metrics</p>
                </div>
                <button type="button" className="btn btn-primary" onClick={openCreateProduct}>
                  <Plus size={16} /> Add Product
                </button>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Total Revenue</div>
                  <div className="kpi-value">{formatINR(stats.kpis.total_revenue)}</div>
                  <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                    30d: {formatINR(stats.kpis.monthly_revenue)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Total Orders</div>
                  <div className="kpi-value">{stats.kpis.total_orders}</div>
                  <div style={{ fontSize: '0.78rem', color: '#d97706', fontWeight: 600 }}>
                    {stats.kpis.pending_orders} active · {stats.kpis.delivered_orders} delivered
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Customers</div>
                  <div className="kpi-value">{stats.kpis.total_customers}</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Registered accounts</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Active Products</div>
                  <div className="kpi-value">{stats.kpis.total_products}</div>
                  <div style={{ fontSize: '0.78rem', color: stats.kpis.low_stock_count > 0 ? '#e11d48' : '#059669', fontWeight: 600 }}>
                    {stats.kpis.low_stock_count} low stock (≤10)
                  </div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="card">
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 14 }}>Revenue Trend (Last 14 Days)</h3>
                  <div style={{ width: '100%', height: 270 }}>
                    <ResponsiveContainer>
                      <AreaChart data={stats.sales_trend}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip formatter={(val) => formatINR(val)} />
                        <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fill="url(#revGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 14 }}>Order Status Breakdown</h3>
                  <div style={{ width: '100%', height: 270 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={stats.status_breakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={52} outerRadius={90} paddingAngle={3}>
                          {stats.status_breakdown.map((entry, idx) => (
                            <Cell key={entry.key} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: 22 }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 14 }}>Revenue by Category</h3>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={stats.revenue_by_category}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="category" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Bar dataKey="revenue" fill="#ea580c" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="charts-grid">
                <div className="card data-table-wrap">
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 12 }}>Top Selling Products</h3>
                  <table className="data-table">
                    <thead><tr><th>Product</th><th>Sold</th><th>Stock</th><th>Price</th></tr></thead>
                    <tbody>
                      {stats.top_products.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong><div style={{ fontSize: '0.74rem', color: '#64748b' }}>{p.brand__name}</div></td>
                          <td>{p.sold_count}</td>
                          <td><span className={`badge ${p.stock <= 10 ? 'badge-red' : 'badge-green'}`}>{p.stock}</span></td>
                          <td>{formatINR(p.selling_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="card data-table-wrap">
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 12 }}>Low Stock Alerts</h3>
                  {stats.low_stock_products.length === 0 ? (
                    <p style={{ color: '#059669', fontSize: '0.88rem' }}>All products are well stocked!</p>
                  ) : (
                    <table className="data-table">
                      <thead><tr><th>Product</th><th>Category</th><th>Left</th></tr></thead>
                      <tbody>
                        {stats.low_stock_products.map((p) => (
                          <tr key={p.id}>
                            <td><strong>{p.name}</strong></td>
                            <td>{p.category__name}</td>
                            <td><span className="badge badge-red">{p.stock}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </>
          )}

          {/* PRODUCTS MANAGEMENT */}
          {section === 'products' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Product &amp; Inventory Management</h2>
                <button type="button" className="btn btn-primary" onClick={openCreateProduct}>
                  <Plus size={16} /> Add New Product
                </button>
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Product</th><th>Category</th><th>Brand</th><th>Price</th><th>Disc.</th><th>Stock</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img src={p.primary_image} alt={p.name} style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{p.name}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{p.product_code}</div>
                          </div>
                        </td>
                        <td>{p.category_name}</td>
                        <td>{p.brand_name}</td>
                        <td><strong>{formatINR(p.selling_price)}</strong></td>
                        <td>{Math.round(p.discount_percentage)}%</td>
                        <td><span className={`badge ${p.stock <= 10 ? 'badge-red' : 'badge-green'}`}>{p.stock}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditProduct(p)}>
                              <Pencil size={13} />
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteProduct(p.id, p.name)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES & BRANDS */}
          {section === 'categories' && (
            <div className="charts-grid">
              <div className="card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 14 }}>Manage Categories</h2>
                <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                  <input className="input" placeholder="New category name" required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                  <input className="input" placeholder="Short description" value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
                  <button type="submit" className="btn btn-navy btn-sm" style={{ alignSelf: 'flex-start' }}>
                    <Plus size={14} /> Add Category
                  </button>
                </form>
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Products</th></tr></thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.product_count}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 14 }}>Manage Brands</h2>
                <form onSubmit={handleCreateBrand} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  <input className="input" placeholder="New brand name" required value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} />
                  <button type="submit" className="btn btn-navy btn-sm">
                    <Plus size={14} /> Add
                  </button>
                </form>
                <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead><tr><th>Brand</th><th>Products</th></tr></thead>
                    <tbody>
                      {brands.map((b) => (
                        <tr key={b.id}><td><strong>{b.name}</strong></td><td>{b.product_count}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS MANAGEMENT */}
          {section === 'orders' && (
            <div className="card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 16 }}>All Orders</h2>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td><strong>{o.order_number}</strong></td>
                        <td>{o.user_name}<div style={{ fontSize: '0.72rem', color: '#64748b' }}>{o.user_email}</div></td>
                        <td>{formatDate(o.created_at)}</td>
                        <td><strong>{formatINR(o.final_total)}</strong></td>
                        <td>
                          <span className="badge badge-slate">{o.payment_method.toUpperCase()}</span>{' '}
                          <span className={`badge ${getStatusBadgeClass(o.payment_status)}`}>{o.payment_status}</span>
                        </td>
                        <td>
                          <select
                            className="sort-select"
                            value={o.status}
                            onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                          >
                            <option value="confirmed">Order Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="out_for_delivery">Out for Delivery</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="returned">Returned</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {section === 'customers' && (
            <div className="card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 16 }}>Registered Customers</h2>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Spent</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.first_name} {c.last_name}</strong>{c.is_staff && <span className="badge badge-amber" style={{ marginLeft: 6 }}>Admin</span>}</td>
                        <td>{c.email}</td>
                        <td>{c.order_count}</td>
                        <td>{formatINR(c.total_spent)}</td>
                        <td><span className={`badge ${c.is_active ? 'badge-green' : 'badge-red'}`}>{c.is_active ? 'Active' : 'Suspended'}</span></td>
                        <td>
                          {!c.is_staff && (
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleCustomer(c.id)}>
                              {c.is_active ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COUPONS */}
          {section === 'coupons' && (
            <div className="card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 16 }}>Coupons &amp; Discounts</h2>
              <form onSubmit={handleCreateCoupon} style={{ background: '#f8fafc', padding: 16, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 20 }}>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className="form-field">
                    <label>Coupon Code</label>
                    <input className="input" required placeholder="SAVE15" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} />
                  </div>
                  <div className="form-field">
                    <label>Type</label>
                    <select className="select" value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}>
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Discount Value</label>
                    <input className="input" type="number" required value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Min Order (₹)</label>
                    <input className="input" type="number" value={couponForm.min_order_amount} onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Max Discount (₹)</label>
                    <input className="input" type="number" value={couponForm.max_discount_amount} onChange={(e) => setCouponForm({ ...couponForm, max_discount_amount: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Description</label>
                    <input className="input" placeholder="15% off on orders..." value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Create Coupon</button>
              </form>

              <table className="data-table">
                <thead><tr><th>Code</th><th>Offer</th><th>Min Order</th><th>Used</th><th>Action</th></tr></thead>
                <tbody>
                  {coupons.map((cp) => (
                    <tr key={cp.id}>
                      <td><span className="badge badge-orange">{cp.code}</span></td>
                      <td>{cp.description || `${cp.discount_value}${cp.discount_type === 'percentage' ? '%' : '₹'} off`}</td>
                      <td>{formatINR(cp.min_order_amount)}</td>
                      <td>{cp.used_count}</td>
                      <td>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteCoupon(cp.id)}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* RETURNS */}
          {section === 'returns' && (
            <div className="card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 16 }}>Return Requests</h2>
              {returns.length === 0 ? (
                <p style={{ color: '#64748b' }}>No return requests submitted yet.</p>
              ) : (
                <table className="data-table">
                  <thead><tr><th>Order</th><th>Customer</th><th>Reason</th><th>Refund</th><th>Status</th></tr></thead>
                  <tbody>
                    {returns.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.order_number}</strong></td>
                        <td>{r.user_name}</td>
                        <td>{r.reason}</td>
                        <td>{formatINR(r.refund_amount)}</td>
                        <td>
                          <select className="sort-select" value={r.status} onChange={(e) => handleReturnStatus(r.id, e.target.value)}>
                            <option value="requested">Requested</option>
                            <option value="approved">Approved</option>
                            <option value="picked_up">Picked Up</option>
                            <option value="refunded">Refunded</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {showProdModal && (
        <div className="modal-backdrop" onClick={() => setShowProdModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                {editingProd ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowProdModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct}>
              <div className="form-grid">
                <div className="form-field">
                  <label>Product Code</label>
                  <input className="input" required value={prodForm.product_code} onChange={(e) => setProdForm({ ...prodForm, product_code: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Product Name</label>
                  <input className="input" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Category</label>
                  <select className="select" required value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label>Brand</label>
                  <select className="select" required value={prodForm.brand} onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label>Original Price (₹)</label>
                  <input className="input" type="number" step="0.01" required value={prodForm.original_price} onChange={(e) => setProdForm({ ...prodForm, original_price: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Discount (%)</label>
                  <input className="input" type="number" step="0.01" min="0" max="90" value={prodForm.discount_percentage} onChange={(e) => setProdForm({ ...prodForm, discount_percentage: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Stock Quantity</label>
                  <input className="input" type="number" required min="0" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} />
                </div>
                <div className="form-field">
                  <label><Upload size={13} /> Upload Primary Image</label>
                  <input className="input" type="file" accept="image/*" onChange={(e) => setImageUploadFile(e.target.files?.[0] || null)} />
                </div>
                <div className="form-field">
                  <label>Sizes (comma-separated)</label>
                  <input className="input" placeholder="S, M, L, XL" value={prodForm.available_sizes} onChange={(e) => setProdForm({ ...prodForm, available_sizes: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Colors (comma-separated)</label>
                  <input className="input" placeholder="Black, Navy, Silver" value={prodForm.available_colors} onChange={(e) => setProdForm({ ...prodForm, available_colors: e.target.value })} />
                </div>
              </div>
              <div className="form-field">
                <label>Description</label>
                <textarea className="textarea" rows={3} required value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
                {[
                  ['is_trending', 'Trending'],
                  ['is_best_seller', 'Best Seller'],
                  ['is_new_arrival', 'New Arrival'],
                  ['is_recommended', 'Recommended'],
                  ['is_todays_deal', "Today's Deal"],
                  ['is_active', 'Active'],
                ].map(([key, lbl]) => (
                  <label key={key} className="filter-option">
                    <input type="checkbox" checked={!!prodForm[key]} onChange={(e) => setProdForm({ ...prodForm, [key]: e.target.checked })} />
                    {lbl}
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowProdModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingProd ? 'Save Changes' : 'Create Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
