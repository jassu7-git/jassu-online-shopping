import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import heroElectronics from '../assets/hero-electronics.jpg'
import heroFashion from '../assets/hero-fashion.jpg'
import heroHome from '../assets/hero-home.jpg'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'

const HERO_SLIDES = [
  {
    id: 'electronics',
    image: heroElectronics,
    eyebrow: 'Flagship Tech Fest · Up to 45% Off',
    title: 'Next-Gen Smartphones, Laptops & Audio',
    subtitle:
      'Upgrade with Apple, Samsung, Sony, Dell & OnePlus. Genuine warranty, instant bank-style coupons, and express doorstep delivery.',
    primaryCta: { label: 'Shop Electronics', to: '/products?category=electronics' },
    secondaryCta: { label: 'Explore Mobiles', to: '/products?category=mobiles' },
  },
  {
    id: 'fashion',
    image: heroFashion,
    eyebrow: 'New Season Edit · Myntra-Grade Curation',
    title: 'Elevated Style for Every Occasion',
    subtitle:
      'Discover trending sneakers, minimalist watches, tailored shirts, ethnic wear & accessories crafted to stand out.',
    primaryCta: { label: 'Shop Fashion', to: '/products?category=fashion-men' },
    secondaryCta: { label: 'View Footwear', to: '/products?category=shoes' },
  },
  {
    id: 'home',
    image: heroHome,
    eyebrow: 'Smart Living · Free Installation on Furniture',
    title: 'Transform Your Home & Daily Rituals',
    subtitle:
      'Barista espresso makers, ergonomic workspace chairs, solid wood desks & smart appliances built for modern homes.',
    primaryCta: { label: 'Shop Home Appliances', to: '/products?category=home-appliances' },
    secondaryCta: { label: 'Browse Furniture', to: '/products?category=furniture' },
  },
]

function useCountdown(hours = 11) {
  const [secs, setSecs] = useState(hours * 3600 + 2742)
  useEffect(() => {
    const id = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 12 * 3600)), 1000)
    return () => clearInterval(id)
  }, [])
  const h = String(Math.floor(secs / 3600)).padStart(2, '0')
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0')
  const s = String(secs % 60).padStart(2, '0')
  return { h, m, s }
}

function ProductSection({ title, subtitle, products, linkTo, linkLabel = 'View All' }) {
  if (!products || products.length === 0) return null
  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
        </div>
        {linkTo && (
          <Link to={linkTo} className="section-link">
            {linkLabel} <ArrowRight size={16} />
          </Link>
        )}
      </div>
      <div className="products-grid">
        {products.slice(0, 8).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

export default function HomePage() {
  const { isAuthenticated } = useAuth()
  const { addToast } = useStore()
  const [data, setData] = useState(null)
  const [recentlyViewed, setRecentlyViewed] = useState([])
  const [loading, setLoading] = useState(true)
  const [slideIdx, setSlideIdx] = useState(0)
  const [email, setEmail] = useState('')
  const [subscribing, setSubscribing] = useState(false)
  const timer = useCountdown(9)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/products/homepage/')
        setData(res.data)
      } catch {
        addToast('Failed to load storefront data.', 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [addToast])

  useEffect(() => {
    if (!isAuthenticated) {
      setRecentlyViewed([])
      return
    }
    api
      .get('/products/recently_viewed/')
      .then((res) => setRecentlyViewed(res.data || []))
      .catch(() => {})
  }, [isAuthenticated])

  useEffect(() => {
    const id = setInterval(() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length), 6000)
    return () => clearInterval(id)
  }, [])

  const handleNewsletter = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubscribing(true)
    try {
      const res = await api.post('/newsletter/subscribe/', { email: email.trim() })
      addToast(res.data.message)
      setEmail('')
    } catch (err) {
      addToast(extractErrorMessage(err, 'Subscription failed.'), 'error')
    } finally {
      setSubscribing(false)
    }
  }

  return (
    <div>
      {/* Hero Banner Carousel */}
      <section className="hero-section">
        <div className="hero-frame">
          {HERO_SLIDES.map((slide, i) => (
            <div key={slide.id} className={`hero-slide ${i === slideIdx ? 'active' : ''}`}>
              <img src={slide.image} alt={slide.title} className="hero-bg-img" />
              <div className={`hero-overlay ${i === 1 ? 'hero-overlay-light' : ''}`}>
                <div className="container" style={{ width: '100%' }}>
                  <div className="hero-content">
                    <span className="hero-eyebrow">
                      <Sparkles size={13} /> {slide.eyebrow}
                    </span>
                    <h1 className="hero-title">{slide.title}</h1>
                    <p className="hero-subtitle">{slide.subtitle}</p>
                    <div className="hero-cta-row">
                      <Link to={slide.primaryCta.to} className="btn btn-primary btn-lg">
                        {slide.primaryCta.label} <ArrowRight size={18} />
                      </Link>
                      <Link
                        to={slide.secondaryCta.to}
                        className="btn btn-outline btn-lg"
                        style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.45)' }}
                      >
                        {slide.secondaryCta.label}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="hero-arrow hero-arrow-left"
            onClick={() => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="Previous banner"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="hero-arrow hero-arrow-right"
            onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
            aria-label="Next banner"
          >
            <ChevronRight size={22} />
          </button>

          <div className="hero-dots">
            {HERO_SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`hero-dot ${i === slideIdx ? 'active' : ''}`}
                onClick={() => setSlideIdx(i)}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="container">
        {/* Trust / Service Strip */}
        <div className="trust-strip">
          <div className="trust-card">
            <div className="trust-icon"><Truck size={22} /></div>
            <div>
              <div className="trust-title">Free Fast Delivery</div>
              <div className="trust-desc">On all orders above ₹499</div>
            </div>
          </div>
          <div className="trust-card">
            <div className="trust-icon"><ShieldCheck size={22} /></div>
            <div>
              <div className="trust-title">100% Authentic Brands</div>
              <div className="trust-desc">Verified warranty included</div>
            </div>
          </div>
          <div className="trust-card">
            <div className="trust-icon"><RotateCcw size={22} /></div>
            <div>
              <div className="trust-title">10-Day Easy Returns</div>
              <div className="trust-desc">Instant pickup &amp; refunds</div>
            </div>
          </div>
          <div className="trust-card">
            <div className="trust-icon"><Headphones size={22} /></div>
            <div>
              <div className="trust-title">24/7 Customer Care</div>
              <div className="trust-desc">Dedicated order support</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center' }}>
            <div className="spinner" />
            <p style={{ marginTop: 12, color: '#64748b' }}>Loading Jassu Online Shopping catalog...</p>
          </div>
        ) : (
          <>
            {/* Shop by Category — all 12 categories */}
            <section className="section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Shop by Category</h2>
                  <p className="section-subtitle">Explore all 12 curated shopping departments</p>
                </div>
                <Link to="/products" className="section-link">
                  Browse All <ArrowRight size={16} />
                </Link>
              </div>
              <div className="categories-grid">
                {data?.categories?.map((cat) => (
                  <Link key={cat.id} to={`/products?category=${cat.slug}`} className="category-card">
                    <div className="category-img-wrap">
                      <img src={cat.image_src} alt={cat.name} loading="lazy" />
                    </div>
                    <div className="category-meta">
                      <div className="category-name">{cat.name}</div>
                      <div className="category-count">{cat.product_count} products</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Today's Deals with Countdown */}
            <section className="section">
              <div className="deals-banner">
                <div>
                  <span className="hero-eyebrow" style={{ marginBottom: 8 }}>
                    <Zap size={13} /> Limited-Time Flash Sale
                  </span>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Today&apos;s Deals</h2>
                  <p style={{ color: '#e2e8f0', fontSize: '0.92rem', marginTop: 4 }}>
                    Handpicked steepest discounts refreshed daily. Stack code <strong>JASSU10</strong> at checkout!
                  </p>
                </div>
                <div className="deals-timer">
                  <div className="timer-box">
                    <div className="timer-val">{timer.h}</div>
                    <div className="timer-lbl">Hrs</div>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1.3rem' }}>:</span>
                  <div className="timer-box">
                    <div className="timer-val">{timer.m}</div>
                    <div className="timer-lbl">Min</div>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1.3rem' }}>:</span>
                  <div className="timer-box">
                    <div className="timer-val">{timer.s}</div>
                    <div className="timer-lbl">Sec</div>
                  </div>
                </div>
                <Link to="/products?todays_deal=true" className="btn btn-amber">
                  View All Deals <ArrowRight size={16} />
                </Link>
              </div>
              <div className="products-grid">
                {data?.todays_deals?.slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>

            {/* Trending Products */}
            <ProductSection
              title={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Flame size={22} color="#ea580c" /> Trending Now
                </span>
              }
              subtitle="Most-shopped favorites across India this week"
              products={data?.trending?.slice(0, 4)}
              linkTo="/products?trending=true"
            />

            {/* Promotional Split Tiles */}
            <div className="promo-grid-2">
              <div className="promo-tile promo-tile-1">
                <div>
                  <span className="badge badge-amber" style={{ marginBottom: 10 }}>Coupon: FESTIVE20</span>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 6 }}>
                    Flat 20% Off on Orders ₹4,999+
                  </h3>
                  <p style={{ color: '#cbd5e1', fontSize: '0.9rem', maxWidth: 380 }}>
                    Save up to ₹3,000 on flagship laptops, smartphones, watches &amp; home appliances.
                  </p>
                </div>
                <Link to="/products?min_discount=15" className="btn btn-amber" style={{ alignSelf: 'flex-start', marginTop: 18 }}>
                  Shop High Discounts <ArrowRight size={16} />
                </Link>
              </div>
              <div className="promo-tile promo-tile-2">
                <div>
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', marginBottom: 10 }}>
                    Coupon: WELCOME200
                  </span>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 6 }}>
                    New Member Welcome Offer
                  </h3>
                  <p style={{ color: '#ffedd5', fontSize: '0.9rem', maxWidth: 380 }}>
                    Get ₹200 instant off on orders above ₹1,499 across fashion, beauty &amp; grocery.
                  </p>
                </div>
                <Link
                  to="/products?new_arrival=true"
                  className="btn"
                  style={{ background: '#0f172a', color: '#fff', alignSelf: 'flex-start', marginTop: 18 }}
                >
                  Explore New Arrivals <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Best-Selling Products */}
            <ProductSection
              title="Best-Selling Products"
              subtitle="Top-rated essentials loved by thousands of shoppers"
              products={data?.best_sellers?.slice(0, 4)}
              linkTo="/products?best_seller=true"
            />

            {/* Special Discounts */}
            <ProductSection
              title="Special Discounts (25%+ Off)"
              subtitle="Maximum savings across top global and Indian brands"
              products={data?.special_discounts?.slice(0, 4)}
              linkTo="/products?min_discount=25&sort=discount"
            />

            {/* New Arrivals */}
            <ProductSection
              title="New Arrivals"
              subtitle="Fresh launches just added to the Jassu catalog"
              products={data?.new_arrivals?.slice(0, 4)}
              linkTo="/products?new_arrival=true&sort=newest"
            />

            {/* Recommended for You */}
            <ProductSection
              title="Recommended For You"
              subtitle="Curated picks matching top ratings and popularity"
              products={data?.recommended?.slice(0, 4)}
              linkTo="/products?recommended=true"
            />

            {/* Recently Viewed (logged-in users) */}
            {recentlyViewed.length > 0 && (
              <ProductSection
                title="Recently Viewed"
                subtitle="Pick up right where you left off"
                products={recentlyViewed.slice(0, 4)}
              />
            )}

            {/* Customer Reviews */}
            {data?.customer_reviews?.length > 0 && (
              <section className="section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">What Our Customers Say</h2>
                    <p className="section-subtitle">Real reviews from verified Jassu shoppers</p>
                  </div>
                </div>
                <div className="reviews-grid">
                  {data.customer_reviews.slice(0, 3).map((r) => (
                    <div key={r.id} className="review-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <span className="rating-pill">
                          {r.rating}.0 <Star size={11} fill="#fff" />
                        </span>
                        {r.is_verified_purchase && (
                          <span className="badge badge-green">Verified Purchase</span>
                        )}
                      </div>
                      <h4 style={{ fontSize: '0.96rem', marginBottom: 6 }}>{r.title}</h4>
                      <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: 1.55, marginBottom: 12 }}>
                        &ldquo;{r.comment}&rdquo;
                      </p>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        <strong style={{ color: '#0f172a' }}>{r.user_name}</strong> ·{' '}
                        <Link to={`/products/${r.product_id}`} style={{ color: '#2563eb' }}>
                          {r.product_name}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Newsletter Subscription */}
        <section className="newsletter-section">
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 6 }}>
              Get Exclusive Flash Deals in Your Inbox
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: '0.92rem' }}>
              Join 50,000+ smart shoppers receiving early access to sales and secret coupon codes.
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              className="newsletter-input"
              placeholder="Enter your email address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-amber btn-lg" disabled={subscribing}>
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
