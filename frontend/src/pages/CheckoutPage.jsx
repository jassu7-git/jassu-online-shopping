import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  Smartphone,
  Tag,
  Truck,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'
import { formatINR } from '../utils/format'

const EMPTY_ADDR = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  postal_code: '',
  address_type: 'home',
}

export default function CheckoutPage() {
  const { cart, fetchCart, addToast } = useStore()
  const navigate = useNavigate()

  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAddr, setNewAddr] = useState(EMPTY_ADDR)
  const [savingAddr, setSavingAddr] = useState(false)

  const [coupons, setCoupons] = useState([])
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)

  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [upiId, setUpiId] = useState('')
  const [card, setCard] = useState({ card_holder: '', card_number: '', card_expiry: '', card_cvv: '' })
  const [notes, setNotes] = useState('')
  const [placing, setPlacing] = useState(false)

  useEffect(() => {
    api.get('/auth/addresses/').then((r) => {
      const list = r.data || []
      setAddresses(list)
      const def = list.find((a) => a.is_default) || list[0]
      if (def) setSelectedAddressId(def.id)
      else setShowAddForm(true)
    })
    api.get('/coupons/active/').then((r) => setCoupons(r.data || [])).catch(() => {})
  }, [])

  const handleSaveAddress = async (e) => {
    e.preventDefault()
    setSavingAddr(true)
    try {
      const { data } = await api.post('/auth/addresses/', newAddr)
      setAddresses((prev) => [data, ...prev])
      setSelectedAddressId(data.id)
      setShowAddForm(false)
      setNewAddr(EMPTY_ADDR)
      addToast('Address saved!')
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not save address.'), 'error')
    } finally {
      setSavingAddr(false)
    }
  }

  const handleApplyCoupon = async (codeOverride) => {
    const code = (codeOverride || couponInput).trim().toUpperCase()
    if (!code) return
    try {
      const { data } = await api.post('/coupons/validate/', { code })
      setAppliedCoupon(data)
      setCouponInput(code)
      addToast(data.message)
    } catch (err) {
      setAppliedCoupon(null)
      addToast(extractErrorMessage(err, 'Invalid coupon code.'), 'error')
    }
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    if (!selectedAddressId) {
      addToast('Please select or add a delivery address.', 'error')
      return
    }
    setPlacing(true)
    try {
      const payload = {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || '',
        notes,
      }
      if (paymentMethod === 'upi') payload.upi_id = upiId.trim()
      if (paymentMethod === 'card') {
        payload.card_holder = card.card_holder.trim()
        payload.card_number = card.card_number.trim()
        payload.card_expiry = card.card_expiry.trim()
        payload.card_cvv = card.card_cvv.trim()
      }
      const { data } = await api.post('/orders/place/', payload)
      // Immediately clear sensitive card input fields from React memory
      setCard({ card_holder: '', card_number: '', card_expiry: '', card_cvv: '' })
      await fetchCart()
      addToast(data.message)
      navigate(`/orders/${data.order.id}`, { state: { justPlaced: true } })
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not place order.'), 'error')
    } finally {
      setPlacing(false)
    }
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div className="empty-state">
          <h2 style={{ color: '#0f172a', marginBottom: 8 }}>No Items to Checkout</h2>
          <p style={{ marginBottom: 18 }}>Add products to your cart before proceeding to checkout.</p>
          <Link to="/products" className="btn btn-primary">Shop Now</Link>
        </div>
      </div>
    )
  }

  const subtotal = Number(cart.subtotal || 0)
  const delivery = Number(cart.delivery_charge || 0)
  const couponDisc = Number(appliedCoupon?.discount_amount || 0)
  const finalTotal = Math.max(0, subtotal - couponDisc + delivery)

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 20 }}>Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="split-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1. Delivery Address */}
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={19} color="#ea580c" /> 1. Select Delivery Address
              </h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddForm((v) => !v)}>
                <Plus size={15} /> {showAddForm ? 'Cancel' : 'Add New'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div style={{ display: 'grid', gap: 10, marginBottom: showAddForm ? 16 : 0 }}>
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'flex-start',
                      border: `1.5px solid ${selectedAddressId === a.id ? '#ea580c' : '#e2e8f0'}`,
                      background: selectedAddressId === a.id ? '#fff7ed' : '#fff',
                      borderRadius: 10,
                      padding: 14,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === a.id}
                      onChange={() => setSelectedAddressId(a.id)}
                      style={{ marginTop: 4 }}
                    />
                    <div style={{ fontSize: '0.88rem' }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                        <strong>{a.full_name}</strong>
                        <span className="badge badge-slate" style={{ textTransform: 'uppercase' }}>{a.address_type}</span>
                        {a.is_default && <span className="badge badge-green">Default</span>}
                      </div>
                      <div style={{ color: '#475569' }}>
                        {a.address_line1}{a.address_line2 ? `, ${a.address_line2}` : ''}, {a.city}, {a.state} - {a.postal_code}
                      </div>
                      <div style={{ color: '#64748b', fontSize: '0.82rem', marginTop: 2 }}>Phone: {a.phone}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {showAddForm && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
                <h4 style={{ marginBottom: 12, fontSize: '0.95rem' }}>New Delivery Address</h4>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Full Name</label>
                    <input className="input" required value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Phone Number</label>
                    <input className="input" required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-field">
                  <label>Address Line 1</label>
                  <input className="input" required value={newAddr.address_line1} onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Address Line 2 (Optional)</label>
                  <input className="input" value={newAddr.address_line2} onChange={(e) => setNewAddr({ ...newAddr, address_line2: e.target.value })} />
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label>City</label>
                    <input className="input" required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>State</label>
                    <input className="input" required value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>PIN Code</label>
                    <input className="input" required value={newAddr.postal_code} onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Type</label>
                    <select className="select" value={newAddr.address_type} onChange={(e) => setNewAddr({ ...newAddr, address_type: e.target.value })}>
                      <option value="home">Home</option>
                      <option value="work">Work</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <button type="button" className="btn btn-navy" disabled={savingAddr} onClick={handleSaveAddress}>
                  {savingAddr ? 'Saving...' : 'Save & Select Address'}
                </button>
              </div>
            )}
          </section>

          {/* 2. Order Review */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', fontWeight: 800, marginBottom: 14 }}>
              2. Review Items ({cart.item_count})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cart.items.map((item) => (
                <div key={item.id} style={{ display: 'flex', gap: 12, alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                  <img src={item.product.primary_image} alt={item.product.name} style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.product.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      Qty: {item.quantity}
                      {item.selected_color ? ` · ${item.selected_color}` : ''}
                      {item.selected_size ? ` · ${item.selected_size}` : ''}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700 }}>{formatINR(item.line_total)}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Payment Method */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Lock size={18} color="#059669" /> 3. Payment Method
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 14 }}>
              Sandbox/test gateway mode. Actual card numbers and CVV are <strong>never stored</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: 14, borderRadius: 10, cursor: 'pointer',
                  border: `1.5px solid ${paymentMethod === 'cod' ? '#ea580c' : '#e2e8f0'}`,
                  background: paymentMethod === 'cod' ? '#fff7ed' : '#fff',
                }}
              >
                <input type="radio" name="pay" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                <Truck size={18} color="#0f172a" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Cash on Delivery (COD)</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Pay conveniently when your order arrives</div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: 14, borderRadius: 10, cursor: 'pointer',
                  border: `1.5px solid ${paymentMethod === 'upi' ? '#ea580c' : '#e2e8f0'}`,
                  background: paymentMethod === 'upi' ? '#fff7ed' : '#fff',
                }}
              >
                <input type="radio" name="pay" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} />
                <Smartphone size={18} color="#1e3a8a" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>UPI (Sandbox Demo)</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Google Pay, PhonePe, Paytm or any UPI ID</div>
                </div>
              </label>
              {paymentMethod === 'upi' && (
                <div style={{ padding: '4px 14px 12px' }}>
                  <input
                    className="input"
                    required
                    placeholder="Enter UPI ID (e.g., rahul@okaxis)"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
              )}

              <label
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: 14, borderRadius: 10, cursor: 'pointer',
                  border: `1.5px solid ${paymentMethod === 'card' ? '#ea580c' : '#e2e8f0'}`,
                  background: paymentMethod === 'card' ? '#fff7ed' : '#fff',
                }}
              >
                <input type="radio" name="pay" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                <CreditCard size={18} color="#059669" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Credit / Debit Card (Test Gateway)</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Visa, Mastercard, RuPay · Only last 4 digits retained</div>
                </div>
              </label>
              {paymentMethod === 'card' && (
                <div style={{ padding: '8px 14px 14px', background: '#f8fafc', borderRadius: 10 }}>
                  <div className="form-field">
                    <label>Name on Card</label>
                    <input className="input" required value={card.card_holder} onChange={(e) => setCard({ ...card, card_holder: e.target.value })} placeholder="Rahul Sharma" />
                  </div>
                  <div className="form-field">
                    <label>Test Card Number</label>
                    <input className="input" required maxLength={19} value={card.card_number} onChange={(e) => setCard({ ...card, card_number: e.target.value })} placeholder="4242 4242 4242 4242" />
                  </div>
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Expiry (MM/YY)</label>
                      <input className="input" required maxLength={5} value={card.card_expiry} onChange={(e) => setCard({ ...card, card_expiry: e.target.value })} placeholder="12/28" />
                    </div>
                    <div className="form-field">
                      <label>CVV (Not Stored)</label>
                      <input className="input" type="password" required maxLength={4} value={card.card_cvv} onChange={(e) => setCard({ ...card, card_cvv: e.target.value })} placeholder="123" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="form-field" style={{ marginTop: 16, marginBottom: 0 }}>
              <label>Order Notes (Optional)</label>
              <input className="input" placeholder="e.g., Leave with security desk if unavailable" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </section>
        </div>

        {/* Summary & Coupon Sidebar */}
        <aside className="card" style={{ position: 'sticky', top: 126 }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tag size={17} color="#ea580c" /> Apply Coupon
          </h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              className="input"
              placeholder="Enter coupon code"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            />
            <button type="button" className="btn btn-navy" onClick={() => handleApplyCoupon()}>
              Apply
            </button>
          </div>
          {appliedCoupon && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: '8px 10px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <CheckCircle2 size={15} /> {appliedCoupon.code} applied (-{formatINR(appliedCoupon.discount_amount)})
            </div>
          )}
          {coupons.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
              {coupons.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="search-dd-chip"
                  onClick={() => handleApplyCoupon(c.code)}
                  title={c.description}
                >
                  {c.code}
                </button>
              ))}
            </div>
          )}

          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 10 }}>Order Total</h3>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          {couponDisc > 0 && (
            <div className="summary-row" style={{ color: '#059669', fontWeight: 600 }}>
              <span>Coupon ({appliedCoupon.code})</span>
              <span>-{formatINR(couponDisc)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Delivery Charges</span>
            <span>{delivery === 0 ? 'FREE' : formatINR(delivery)}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Payable Amount</span>
            <span>{formatINR(finalTotal)}</span>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} disabled={placing}>
            {placing ? 'Placing Order...' : `Place Order · ${formatINR(finalTotal)}`}
          </button>
        </aside>
      </form>
    </div>
  )
}
