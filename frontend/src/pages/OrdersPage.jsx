import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package } from 'lucide-react'
import api from '../services/api'
import { formatDate, formatINR, getStatusBadgeClass } from '../utils/format'

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/orders/')
      .then((res) => setOrders(res.data.results || res.data || []))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="container" style={{ padding: '70px 0', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 18 }}>My Orders &amp; Tracking</h1>

      {orders.length === 0 ? (
        <div className="empty-state">
          <Package size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
          <h3 style={{ color: '#0f172a', marginBottom: 8 }}>No Orders Yet</h3>
          <p style={{ marginBottom: 18 }}>When you place an order, you can track every step right here.</p>
          <Link to="/products" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
                    Order #{order.order_number}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Placed on {formatDate(order.created_at)} · {order.items.length} item(s) · Payment: {order.payment_method.toUpperCase()}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                    {order.status_display}
                  </span>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.08rem' }}>
                    {formatINR(order.final_total)}
                  </span>
                  <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm">
                    Track Order <ArrowRight size={14} />
                  </Link>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {order.items.slice(0, 4).map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: '8px 12px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                    {item.product_image && (
                      <img src={item.product_image} alt={item.product_name} style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover' }} />
                    )}
                    <div style={{ fontSize: '0.82rem' }}>
                      <div style={{ fontWeight: 600 }}>{item.product_name}</div>
                      <div style={{ color: '#64748b' }}>Qty {item.quantity} · {formatINR(item.unit_price)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
