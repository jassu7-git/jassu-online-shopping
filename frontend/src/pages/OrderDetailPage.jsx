import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  MapPin,
  Package,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'
import { formatDateTime, formatINR, getStatusBadgeClass } from '../utils/format'

export default function OrderDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { addToast } = useStore()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showReturn, setShowReturn] = useState(false)
  const [returnForm, setReturnForm] = useState({ reason: 'damaged', description: '' })

  const loadOrder = async () => {
    try {
      const { data } = await api.get(`/orders/${id}/`)
      setOrder(data)
    } catch {
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrder()
  }, [id])

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return
    try {
      const { data } = await api.post(`/orders/${id}/cancel/`, { reason: 'Cancelled by customer' })
      setOrder(data.order)
      addToast(data.message, 'info')
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not cancel order.'), 'error')
    }
  }

  const handleReturnSubmit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post(`/orders/${id}/request_return/`, returnForm)
      setOrder(data.order)
      setShowReturn(false)
      addToast(data.message)
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not submit return request.'), 'error')
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '70px 0', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div className="empty-state">
          <h2 style={{ color: '#0f172a' }}>Order Not Found</h2>
          <Link to="/orders" className="btn btn-primary" style={{ marginTop: 14 }}>Back to My Orders</Link>
        </div>
      </div>
    )
  }

  const canCancel = ['confirmed', 'processing'].includes(order.status)
  const canReturn = order.status === 'delivered'

  return (
    <div className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
      {location.state?.justPlaced && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #6ee7b7',
            borderRadius: 14,
            padding: '18px 22px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <CheckCircle2 size={32} color="#059669" />
          <div>
            <h2 style={{ color: '#065f46', fontSize: '1.15rem', fontWeight: 800 }}>
              Order Confirmed! Thank you for shopping with Jassu Online Shopping.
            </h2>
            <p style={{ color: '#047857', fontSize: '0.88rem' }}>
              Order ID <strong>{order.order_number}</strong> is confirmed and being prepared for dispatch.
            </p>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <Link to="/orders" style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}>← Back to My Orders</Link>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 4 }}>Order #{order.order_number}</h1>
          <p style={{ fontSize: '0.84rem', color: '#64748b' }}>Placed on {formatDateTime(order.created_at)}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`badge ${getStatusBadgeClass(order.status)}`} style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
            {order.status_display}
          </span>
          {canCancel && (
            <button type="button" className="btn btn-danger btn-sm" onClick={handleCancel}>
              <XCircle size={15} /> Cancel Order
            </button>
          )}
          {canReturn && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowReturn((v) => !v)}>
              <RotateCcw size={15} /> Request Return
            </button>
          )}
        </div>
      </div>

      {/* Order Tracking Timeline */}
      <section className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 6 }}>Order Tracking Timeline</h2>
        {order.status === 'cancelled' ? (
          <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 10, padding: 14, color: '#9f1239', fontSize: '0.9rem' }}>
            <strong>Order Cancelled</strong> — {order.cancel_reason || 'Cancelled'} ({formatDateTime(order.cancelled_at)})
          </div>
        ) : (
          <div className="timeline">
            {order.timeline?.map((step, idx) => (
              <div key={step.key} className={`timeline-step ${step.completed ? 'completed' : ''} ${step.current ? 'current' : ''}`}>
                <div className="timeline-dot">
                  {idx === 3 ? <Truck size={17} /> : idx === 4 ? <CheckCircle2 size={17} /> : <Package size={17} />}
                </div>
                <div>
                  <div className="timeline-label">{step.label}</div>
                  <div className="timeline-time">{step.timestamp ? formatDateTime(step.timestamp) : 'Pending'}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showReturn && (
          <form onSubmit={handleReturnSubmit} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16, marginTop: 14 }}>
            <h4 style={{ marginBottom: 10 }}>Request Return / Refund</h4>
            <div className="form-field">
              <label>Reason</label>
              <select className="select" value={returnForm.reason} onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}>
                <option value="damaged">Item arrived damaged or defective</option>
                <option value="wrong_item">Wrong item delivered</option>
                <option value="size_issue">Size or fit issue</option>
                <option value="not_as_described">Product not as described</option>
                <option value="changed_mind">No longer needed</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-field">
              <label>Additional Details</label>
              <textarea className="textarea" rows={2} value={returnForm.description} onChange={(e) => setReturnForm({ ...returnForm, description: e.target.value })} placeholder="Describe the issue..." />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Submit Return Request</button>
          </form>
        )}

        {order.returns?.length > 0 && (
          <div style={{ marginTop: 14, background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 10, padding: 14, fontSize: '0.86rem' }}>
            <strong>Return Status:</strong>{' '}
            <span className={`badge ${getStatusBadgeClass(order.returns[0].status)}`}>{order.returns[0].status}</span>{' '}
            · Refund amount: {formatINR(order.returns[0].refund_amount)}
            {order.returns[0].admin_note && <div style={{ marginTop: 4, color: '#9a3412' }}>Note: {order.returns[0].admin_note}</div>}
          </div>
        )}
      </section>

      <div className="split-layout">
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 14 }}>Ordered Items</h2>
          {order.items.map((item) => (
            <div key={item.id} style={{ display: 'flex', gap: 14, alignItems: 'center', borderBottom: '1px solid #e2e8f0', padding: '12px 0' }}>
              {item.product_image && (
                <img src={item.product_image} alt={item.product_name} style={{ width: 68, height: 68, borderRadius: 10, objectFit: 'cover' }} />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>{item.brand_name}</div>
                <div style={{ fontWeight: 700 }}>{item.product_name}</div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Qty: {item.quantity} × {formatINR(item.unit_price)}
                  {item.selected_color ? ` · ${item.selected_color}` : ''}
                  {item.selected_size ? ` · ${item.selected_size}` : ''}
                </div>
              </div>
              <div style={{ fontWeight: 800 }}>{formatINR(item.line_total)}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <MapPin size={17} color="#ea580c" /> Delivery Address
            </h3>
            <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.55 }}>
              <strong>{order.shipping_full_name}</strong>
              <div>{order.shipping_address_line1}</div>
              {order.shipping_address_line2 && <div>{order.shipping_address_line2}</div>}
              <div>{order.shipping_city}, {order.shipping_state} - {order.shipping_postal_code}</div>
              <div>{order.shipping_country}</div>
              <div style={{ marginTop: 4 }}>Phone: {order.shipping_phone}</div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 10 }}>Payment Summary</h3>
            <div className="summary-row">
              <span>Method</span>
              <span style={{ fontWeight: 700 }}>{order.payment_method.toUpperCase()}</span>
            </div>
            <div className="summary-row">
              <span>Payment Status</span>
              <span className={`badge ${getStatusBadgeClass(order.payment_status)}`}>{order.payment_status}</span>
            </div>
            {order.payment_info?.transaction_id && (
              <div className="summary-row">
                <span>Txn ID</span>
                <span style={{ fontSize: '0.76rem', fontWeight: 600 }}>{order.payment_info.transaction_id}</span>
              </div>
            )}
            {order.payment_info?.card_last4 && (
              <div className="summary-row">
                <span>Card</span>
                <span>{order.payment_info.card_brand} •••• {order.payment_info.card_last4}</span>
              </div>
            )}
            {order.payment_info?.upi_id_masked && (
              <div className="summary-row">
                <span>UPI</span>
                <span>{order.payment_info.upi_id_masked}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {Number(order.coupon_discount) > 0 && (
              <div className="summary-row" style={{ color: '#059669' }}>
                <span>Coupon ({order.coupon_code})</span>
                <span>-{formatINR(order.coupon_discount)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Delivery</span>
              <span>{Number(order.delivery_charge) === 0 ? 'FREE' : formatINR(order.delivery_charge)}</span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>{formatINR(order.final_total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
