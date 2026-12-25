import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatINR } from '../utils/format'

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem } = useStore()
  const navigate = useNavigate()

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container" style={{ padding: '56px 20px' }}>
        <div className="empty-state">
          <ShoppingBag size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
          <h2 style={{ color: '#0f172a', marginBottom: 8 }}>Your Shopping Cart is Empty</h2>
          <p style={{ marginBottom: 20 }}>Looks like you haven&apos;t added anything yet. Let&apos;s explore top deals!</p>
          <Link to="/products" className="btn btn-primary btn-lg">
            Start Shopping <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    )
  }

  const amountForFree = Number(cart.amount_for_free_delivery || 0)

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <h1 style={{ fontSize: '1.7rem', fontWeight: 800, marginBottom: 6 }}>
        Shopping Cart ({cart.item_count} {cart.item_count === 1 ? 'item' : 'items'})
      </h1>
      <p style={{ color: '#64748b', fontSize: '0.88rem', marginBottom: 20 }}>
        {amountForFree > 0
          ? `Add ${formatINR(amountForFree)} more for FREE express delivery!`
          : 'You unlocked FREE express delivery on this order!'}
      </p>

      <div className="split-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="card"
              style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 16, flexWrap: 'wrap' }}
            >
              <Link to={`/products/${item.product.id}`} style={{ flexShrink: 0 }}>
                <img
                  src={item.product.primary_image}
                  alt={item.product.name}
                  style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 10, background: '#f1f5f9' }}
                />
              </Link>

              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  {item.product.brand_name}
                </div>
                <Link
                  to={`/products/${item.product.id}`}
                  style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a', display: 'block', margin: '2px 0 6px' }}
                >
                  {item.product.name}
                </Link>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.78rem', color: '#64748b', marginBottom: 8 }}>
                  {item.selected_color && <span>Color: <strong>{item.selected_color}</strong></span>}
                  {item.selected_size && <span>Size: <strong>{item.selected_size}</strong></span>}
                  <span style={{ color: item.max_available <= 5 ? '#d97706' : '#059669', fontWeight: 600 }}>
                    {item.max_available} in stock
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div className="qty-control">
                    <button
                      type="button"
                      onClick={() => updateCartItem(item.id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.max_available}
                      onClick={() => updateCartItem(item.id, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#e11d48' }}
                    onClick={() => removeCartItem(item.id)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>

              <div style={{ textAlign: 'right', minWidth: 110 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {formatINR(item.line_total)}
                </div>
                {Number(item.line_savings) > 0 && (
                  <>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', textDecoration: 'line-through' }}>
                      {formatINR(item.line_mrp)}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}>
                      Save {formatINR(item.line_savings)}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <aside className="card" style={{ position: 'sticky', top: 126 }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: 14 }}>Price Summary</h3>
          <div className="summary-row">
            <span>Total MRP ({cart.item_count} items)</span>
            <span>{formatINR(cart.total_mrp)}</span>
          </div>
          <div className="summary-row" style={{ color: '#059669', fontWeight: 600 }}>
            <span>Product Discount</span>
            <span>-{formatINR(cart.product_discount)}</span>
          </div>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatINR(cart.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery Charges</span>
            <span style={{ color: Number(cart.delivery_charge) === 0 ? '#059669' : 'inherit', fontWeight: 600 }}>
              {Number(cart.delivery_charge) === 0 ? 'FREE' : formatINR(cart.delivery_charge)}
            </span>
          </div>
          <div className="summary-row summary-total">
            <span>Total Amount</span>
            <span>{formatINR(cart.final_total)}</span>
          </div>
          {Number(cart.product_discount) > 0 && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: '9px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, margin: '12px 0' }}>
              You are saving {formatINR(cart.product_discount)} on this order!
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout <ArrowRight size={17} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, fontSize: '0.76rem', color: '#64748b' }}>
            <ShieldCheck size={15} color="#059669" /> Safe &amp; Secure Sandbox Checkout
          </div>
        </aside>
      </div>
    </div>
  )
}
