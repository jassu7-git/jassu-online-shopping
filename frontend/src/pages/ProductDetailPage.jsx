import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'
import { formatDate, formatINR } from '../utils/format'

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { addToCart, toggleWishlist, isWishlisted, addToast } = useStore()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [activeImg, setActiveImg] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' })
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
    const load = async () => {
      setLoading(true)
      try {
        const [{ data: prod }, { data: rel }] = await Promise.all([
          api.get(`/products/${id}/`),
          api.get(`/products/${id}/related/`),
        ])
        setProduct(prod)
        setRelated(rel || [])
        setActiveImg(prod.primary_image || prod.images?.[0]?.url || '')
        setSelectedSize(prod.available_sizes?.[0] || '')
        setSelectedColor(prod.available_colors?.[0] || '')
        setQuantity(1)
      } catch {
        setProduct(null)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div className="empty-state">
          <h2 style={{ color: '#0f172a', marginBottom: 8 }}>Product Not Found</h2>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: 12 }}>
            Back to Catalog
          </Link>
        </div>
      </div>
    )
  }

  const discountPct = Math.round(Number(product.discount_percentage || 0))
  const savings = Number(product.original_price) - Number(product.selling_price)
  const wishlisted = isWishlisted(product.id)

  const handleAdd = async (buyNow = false) => {
    const res = await addToCart(product.id, quantity, selectedSize, selectedColor)
    if (res.needsAuth) {
      navigate('/login', { state: { from: `/products/${product.id}` } })
      return
    }
    if (res.ok && buyNow) {
      navigate('/checkout')
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      addToast('Please sign in to submit a review.', 'info')
      navigate('/login', { state: { from: `/products/${product.id}` } })
      return
    }
    setSubmittingReview(true)
    try {
      const { data } = await api.post(`/products/${product.id}/add_review/`, reviewForm)
      addToast(data.message)
      const refreshed = await api.get(`/products/${product.id}/`)
      setProduct(refreshed.data)
      setReviewForm({ rating: 5, title: '', comment: '' })
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not submit review.'), 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  return (
    <div className="container" style={{ paddingTop: 22, paddingBottom: 48 }}>
      {/* Breadcrumb */}
      <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: 16 }}>
        <Link to="/">Home</Link> /{' '}
        <Link to={`/products?category=${product.category_slug}`}>{product.category_name}</Link> /{' '}
        <span style={{ color: '#0f172a', fontWeight: 600 }}>{product.name}</span>
      </div>

      {/* Main Product Section */}
      <div className="pdp-grid">
        <div>
          <div className="pdp-gallery-main">
            <img src={activeImg || product.primary_image} alt={product.name} />
          </div>
          {product.images?.length > 1 && (
            <div className="pdp-thumbs">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  className={`pdp-thumb ${activeImg === img.url ? 'active' : ''}`}
                  onClick={() => setActiveImg(img.url)}
                >
                  <img src={img.url} alt={img.alt_text || product.name} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span className="badge badge-indigo">{product.brand_name}</span>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>ID: {product.product_code}</span>
            {product.is_todays_deal && (
              <span className="badge badge-orange"><Zap size={11} /> Today&apos;s Deal</span>
            )}
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>
            {product.name}
          </h1>

          <div className="product-rating-row" style={{ marginBottom: 16 }}>
            <span className="rating-pill" style={{ fontSize: '0.82rem', padding: '3px 9px' }}>
              {Number(product.rating_avg || 0).toFixed(1)} <Star size={12} fill="#fff" />
            </span>
            <span style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 500 }}>
              {product.review_count} ratings &amp; reviews
            </span>
            <span style={{ marginLeft: 'auto' }}>
              {product.stock > 0 ? (
                <span className="badge badge-green">In Stock ({product.stock} left)</span>
              ) : (
                <span className="badge badge-red">Out of Stock</span>
              )}
            </span>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 16,
              marginBottom: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, color: '#0f172a' }}>
                {formatINR(product.selling_price)}
              </span>
              {discountPct > 0 && (
                <>
                  <span style={{ fontSize: '1.05rem', color: '#94a3b8', textDecoration: 'line-through' }}>
                    {formatINR(product.original_price)}
                  </span>
                  <span className="badge badge-orange" style={{ fontSize: '0.82rem' }}>
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>
            {savings > 0 && (
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#059669', marginTop: 4 }}>
                You save {formatINR(savings)} · Inclusive of all taxes
              </div>
            )}
          </div>

          {/* Colors */}
          {product.available_colors?.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
                Color: <span style={{ color: '#475569', fontWeight: 500 }}>{selectedColor}</span>
              </div>
              <div className="option-pills">
                {product.available_colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`option-pill ${selectedColor === c ? 'active' : ''}`}
                    onClick={() => setSelectedColor(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          {product.available_sizes?.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
                Size / Variant: <span style={{ color: '#475569', fontWeight: 500 }}>{selectedSize}</span>
              </div>
              <div className="option-pills">
                {product.available_sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`option-pill ${selectedSize === s ? 'active' : ''}`}
                    onClick={() => setSelectedSize(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
            <div className="qty-control">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
              <span>{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}>+</button>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              disabled={product.stock <= 0}
              onClick={() => handleAdd(false)}
            >
              <ShoppingCart size={18} /> Add to Cart
            </button>
            <button
              type="button"
              className="btn btn-navy btn-lg"
              style={{ flex: 1 }}
              disabled={product.stock <= 0}
              onClick={() => handleAdd(true)}
            >
              <Zap size={18} /> Buy Now
            </button>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => toggleWishlist(product.id).then((r) => r.needsAuth && navigate('/login'))}
              title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart size={19} fill={wishlisted ? '#e11d48' : 'none'} color={wishlisted ? '#e11d48' : 'currentColor'} />
            </button>
          </div>

          <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.65, marginBottom: 18 }}>
            {product.description}
          </p>

          {product.highlights?.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 8 }}>Key Highlights</h3>
              <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {product.highlights.map((h, i) => (
                  <li key={i} style={{ display: 'flex', gap: 8, fontSize: '0.88rem', color: '#334155' }}>
                    <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
              <Truck size={18} color="#1e3a8a" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700 }}>Free Delivery</div>
              <div style={{ color: '#64748b' }}>Orders above ₹499</div>
            </div>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
              <RotateCcw size={18} color="#1e3a8a" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700 }}>10-Day Returns</div>
              <div style={{ color: '#64748b' }}>Easy replacement</div>
            </div>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
              <ShieldCheck size={18} color="#1e3a8a" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700 }}>Genuine Product</div>
              <div style={{ color: '#64748b' }}>Brand warranty</div>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications */}
      {product.specifications && Object.keys(product.specifications).length > 0 && (
        <section className="card" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 14 }}>Specifications</h2>
          <table className="spec-table">
            <tbody>
              {Object.entries(product.specifications).map(([k, v]) => (
                <tr key={k}>
                  <th>{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Customer Reviews + Write Review */}
      <section className="card" style={{ marginBottom: 36 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 28 }} className="reviews-split">
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 8 }}>Write a Review</h2>
            <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: 14 }}>
              Share your experience to help other shoppers.
            </p>
            <form onSubmit={handleReviewSubmit}>
              <div className="form-field">
                <label>Rating</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`option-pill ${reviewForm.rating === n ? 'active' : ''}`}
                      onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                    >
                      {n} ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-field">
                <label>Review Title</label>
                <input
                  className="input"
                  required
                  placeholder="e.g., Amazing value for money"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Your Review</label>
                <textarea
                  className="textarea"
                  rows={3}
                  required
                  placeholder="Tell shoppers what you loved or disliked..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-navy" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 14 }}>
              Customer Reviews ({product.reviews?.length || 0})
            </h2>
            {product.reviews?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {product.reviews.map((r) => (
                  <div key={r.id} style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="rating-pill">{r.rating}.0 <Star size={10} fill="#fff" /></span>
                      <strong style={{ fontSize: '0.92rem' }}>{r.title}</strong>
                      {r.is_verified_purchase && (
                        <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Verified</span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 5 }}>{r.comment}</p>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      {r.user_name} · {formatDate(r.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No reviews yet. Be the first to review this product!</p>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">Related Products</h2>
          </div>
          <div className="products-grid">
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
