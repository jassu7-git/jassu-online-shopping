import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Search,
  ShoppingCart,
  User,
  Zap,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import api from '../services/api'
import { formatINR } from '../utils/format'

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { categories, cart, wishlist, addToast } = useStore()
  const navigate = useNavigate()
  const location = useLocation()

  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState(null)
  const [showSuggest, setShowSuggest] = useState(false)
  const [showAccountMenu, setShowAccountMenu] = useState(false)

  const searchRef = useRef(null)
  const accountRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggest(false)
      if (accountRef.current && !accountRef.current.contains(e.target)) setShowAccountMenu(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setSuggestions(null)
      return
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products/suggestions/', { params: { q: trimmed } })
        setSuggestions(data)
        setShowSuggest(true)
      } catch {
        // silent
      }
    }, 220)
    return () => clearTimeout(timer)
  }, [query])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setShowSuggest(false)
    const trimmed = query.trim()
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products')
  }

  const handleLogout = async () => {
    setShowAccountMenu(false)
    await logout()
    addToast('Signed out successfully.', 'info')
    navigate('/')
  }

  const currentCat = new URLSearchParams(location.search).get('category') || ''

  return (
    <>
      <div className="promo-strip">
        <div className="container promo-strip-inner">
          <span>
            <Zap size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
            Mega Festive Sale is Live — Up to <strong>60% OFF</strong> across Electronics, Fashion &amp; Home!
          </span>
          <span>
            Free Express Delivery above ₹499 | Extra 10% off with code <span className="promo-code-chip">JASSU10</span>
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container">
          <div className="header-main">
            <Link to="/" className="brand-logo">
              <span className="brand-mark">J</span>
              <span className="brand-text-wrap">
                <span className="brand-title">Jassu</span>
                <span className="brand-subtitle">Online Shopping</span>
              </span>
            </Link>

            {/* Search with autocomplete */}
            <div className="search-wrapper" ref={searchRef}>
              <form className="search-form" onSubmit={handleSearchSubmit}>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search for mobiles, laptops, sneakers, watches, brands..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => suggestions && setShowSuggest(true)}
                  aria-label="Search products"
                />
                <button type="submit" className="search-submit-btn" aria-label="Search">
                  <Search size={20} />
                </button>
              </form>

              {showSuggest && suggestions && (
                <div className="search-dropdown">
                  {(suggestions.categories?.length > 0 || suggestions.brands?.length > 0) && (
                    <div className="search-dd-section">
                      <div className="search-dd-label">Quick Filters</div>
                      <div className="search-dd-chips">
                        {suggestions.categories?.map((c) => (
                          <button
                            key={`c-${c.id}`}
                            type="button"
                            className="search-dd-chip"
                            onClick={() => {
                              setShowSuggest(false)
                              navigate(`/products?category=${c.slug}`)
                            }}
                          >
                            {c.name}
                          </button>
                        ))}
                        {suggestions.brands?.map((b) => (
                          <button
                            key={`b-${b.id}`}
                            type="button"
                            className="search-dd-chip"
                            onClick={() => {
                              setShowSuggest(false)
                              navigate(`/products?brand=${b.slug}`)
                            }}
                          >
                            Brand: {b.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {suggestions.products?.length > 0 ? (
                    <div className="search-dd-section">
                      <div className="search-dd-label">Matching Products</div>
                      {suggestions.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/products/${p.id}`}
                          className="search-dd-item"
                          onClick={() => setShowSuggest(false)}
                        >
                          <img src={p.image} alt={p.name} />
                          <div>
                            <div className="search-dd-item-title">{p.name}</div>
                            <div className="search-dd-item-meta">
                              {p.brand} · {p.category} · <strong>{formatINR(p.selling_price)}</strong>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="search-dd-section" style={{ color: '#64748b', fontSize: '0.86rem' }}>
                      No matching products found for “{query}”.
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="header-actions">
              {isAdmin && (
                <Link to="/admin" className="nav-action nav-admin-pill">
                  <LayoutDashboard size={17} />
                  <span className="mobile-hide-label">Admin</span>
                </Link>
              )}

              <Link to="/wishlist" className="nav-action" title="Wishlist">
                <Heart size={20} />
                <span className="mobile-hide-label">Wishlist</span>
                {wishlist.length > 0 && <span className="nav-badge-count">{wishlist.length}</span>}
              </Link>

              <Link to="/cart" className="nav-action" title="Shopping Cart">
                <ShoppingCart size={20} />
                <span className="mobile-hide-label">Cart</span>
                {cart.item_count > 0 && <span className="nav-badge-count">{cart.item_count}</span>}
              </Link>

              {isAuthenticated ? (
                <div className="account-menu-wrap" ref={accountRef}>
                  <button
                    type="button"
                    className="nav-action"
                    onClick={() => setShowAccountMenu((v) => !v)}
                  >
                    <User size={19} />
                    <span className="mobile-hide-label">{user?.first_name || user?.username}</span>
                    <ChevronDown size={14} />
                  </button>
                  {showAccountMenu && (
                    <div className="account-dropdown">
                      <div className="account-dd-header">
                        <div className="account-dd-name">{user?.full_name || user?.username}</div>
                        <div className="account-dd-email">{user?.email}</div>
                      </div>
                      <Link to="/profile" className="account-dd-item" onClick={() => setShowAccountMenu(false)}>
                        <User size={16} /> My Profile &amp; Addresses
                      </Link>
                      <Link to="/orders" className="account-dd-item" onClick={() => setShowAccountMenu(false)}>
                        <Package size={16} /> My Orders &amp; Tracking
                      </Link>
                      <Link to="/wishlist" className="account-dd-item" onClick={() => setShowAccountMenu(false)}>
                        <Heart size={16} /> Saved Wishlist
                      </Link>
                      {isAdmin && (
                        <Link to="/admin" className="account-dd-item" onClick={() => setShowAccountMenu(false)}>
                          <LayoutDashboard size={16} /> Admin Dashboard
                        </Link>
                      )}
                      <button type="button" className="account-dd-item account-dd-danger" onClick={handleLogout}>
                        <LogOut size={16} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login" className="btn btn-amber btn-sm">
                  <User size={15} /> Sign In
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Category Navigation Ribbon */}
        <nav className="cat-nav" aria-label="Product categories">
          <div className="container cat-nav-inner">
            <Link
              to="/products"
              className={`cat-nav-link ${location.pathname === '/products' && !currentCat ? 'active' : ''}`}
            >
              All Products
            </Link>
            <Link to="/products?todays_deal=true" className="cat-nav-link" style={{ color: '#fbbf24' }}>
              Today&apos;s Deals
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${cat.slug}`}
                className={`cat-nav-link ${currentCat === cat.slug ? 'active' : ''}`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  )
}
