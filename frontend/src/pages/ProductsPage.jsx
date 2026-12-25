import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import api from '../services/api'

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Customer Ratings' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'discount', label: 'Highest Discount' },
]

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { categories } = useStore()
  const [brands, setBrands] = useState([])
  const [products, setProducts] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const page = Number(searchParams.get('page') || 1)
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const brand = searchParams.get('brand') || ''
  const sort = searchParams.get('sort') || 'popularity'
  const minPrice = searchParams.get('min_price') || ''
  const maxPrice = searchParams.get('max_price') || ''
  const minDiscount = searchParams.get('min_discount') || ''
  const minRating = searchParams.get('min_rating') || ''
  const inStock = searchParams.get('in_stock') === 'true'
  const todaysDeal = searchParams.get('todays_deal') === 'true'

  useEffect(() => {
    api.get('/brands/').then((r) => setBrands(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true)
      try {
        const params = Object.fromEntries(searchParams.entries())
        if (!params.sort) params.sort = 'popularity'
        const { data } = await api.get('/products/', { params })
        setProducts(data.results || data)
        setTotalCount(data.count ?? (data.results?.length || 0))
      } catch {
        setProducts([])
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [searchParams])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value === '' || value === false || value === null) {
      next.delete(key)
    } else {
      next.set(key, String(value))
    }
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  const clearAll = () => {
    setSearchParams({})
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / 12))
  const activeCatObj = categories.find((c) => c.slug === category)

  let heading = 'All Products'
  if (search) heading = `Search results for “${search}”`
  else if (activeCatObj) heading = activeCatObj.name
  else if (todaysDeal) heading = "Today's Deals"
  else if (searchParams.get('trending') === 'true') heading = 'Trending Now'
  else if (searchParams.get('best_seller') === 'true') heading = 'Best-Selling Products'
  else if (searchParams.get('new_arrival') === 'true') heading = 'New Arrivals'
  else if (searchParams.get('recommended') === 'true') heading = 'Recommended For You'

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>{heading}</h1>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginTop: 2 }}>
            Showing {products.length} of {totalCount} product(s)
          </p>
        </div>
        {(search || category || brand || minPrice || maxPrice || minDiscount || minRating || inStock || todaysDeal) && (
          <button type="button" className="btn btn-outline btn-sm" onClick={clearAll}>
            <X size={14} /> Clear All Filters
          </button>
        )}
      </div>

      <div className="catalog-layout">
        {/* Sidebar Filters */}
        <aside className="filter-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Filter size={17} color="#0f172a" />
            <h3 style={{ fontSize: '1rem', fontWeight: 800 }}>Filters</h3>
          </div>

          <div className="filter-group">
            <div className="filter-title">Category</div>
            <label className="filter-option">
              <input
                type="radio"
                name="category"
                checked={!category}
                onChange={() => updateParam('category', '')}
              />
              All Categories
            </label>
            {categories.map((c) => (
              <label key={c.id} className="filter-option">
                <input
                  type="radio"
                  name="category"
                  checked={category === c.slug}
                  onChange={() => updateParam('category', c.slug)}
                />
                <span>{c.name}</span>
                <span style={{ marginLeft: 'auto', fontSize: '0.74rem', color: '#94a3b8' }}>
                  {c.product_count}
                </span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-title">Price Range (₹)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                type="number"
                className="input"
                placeholder="Min"
                style={{ padding: '7px 10px', fontSize: '0.84rem' }}
                value={minPrice}
                onChange={(e) => updateParam('min_price', e.target.value)}
              />
              <input
                type="number"
                className="input"
                placeholder="Max"
                style={{ padding: '7px 10px', fontSize: '0.84rem' }}
                value={maxPrice}
                onChange={(e) => updateParam('max_price', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <div className="filter-title">Brand</div>
            <select
              className="select"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
              value={brand}
              onChange={(e) => updateParam('brand', e.target.value)}
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name} ({b.product_count})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <div className="filter-title">Discount</div>
            {[
              { v: '', l: 'Any Discount' },
              { v: '10', l: '10% or more' },
              { v: '20', l: '20% or more' },
              { v: '30', l: '30% or more' },
              { v: '40', l: '40% or more' },
            ].map((opt) => (
              <label key={opt.l} className="filter-option">
                <input
                  type="radio"
                  name="min_discount"
                  checked={minDiscount === opt.v}
                  onChange={() => updateParam('min_discount', opt.v)}
                />
                {opt.l}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-title">Customer Rating</div>
            {[
              { v: '', l: 'All Ratings' },
              { v: '4.5', l: '4.5★ & above' },
              { v: '4', l: '4.0★ & above' },
              { v: '3', l: '3.0★ & above' },
            ].map((opt) => (
              <label key={opt.l} className="filter-option">
                <input
                  type="radio"
                  name="min_rating"
                  checked={minRating === opt.v}
                  onChange={() => updateParam('min_rating', opt.v)}
                />
                {opt.l}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <label className="filter-option">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateParam('in_stock', e.target.checked ? 'true' : '')}
              />
              In Stock Only
            </label>
            <label className="filter-option">
              <input
                type="checkbox"
                checked={todaysDeal}
                onChange={(e) => updateParam('todays_deal', e.target.checked ? 'true' : '')}
              />
              Today&apos;s Deals Only
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div>
          <div className="catalog-toolbar">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {category && (
                <span className="badge badge-blue">
                  {activeCatObj?.name || category}
                </span>
              )}
              {brand && <span className="badge badge-indigo">Brand: {brand}</span>}
              {minDiscount && <span className="badge badge-orange">{minDiscount}%+ Off</span>}
              {!category && !brand && !minDiscount && (
                <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                  Use filters to refine your search
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="sort-select" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#475569' }}>
                Sort by:
              </label>
              <select
                id="sort-select"
                className="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '70px 0', textAlign: 'center' }}>
              <div className="spinner" />
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <h3 style={{ color: '#0f172a', marginBottom: 8 }}>No products match your filters</h3>
              <p style={{ marginBottom: 18 }}>Try adjusting price range, category, or search keywords.</p>
              <button type="button" className="btn btn-primary" onClick={clearAll}>
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={page <= 1}
                    onClick={() => updateParam('page', page - 1)}
                  >
                    ‹
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`page-btn ${n === page ? 'active' : ''}`}
                      onClick={() => updateParam('page', n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="page-btn"
                    disabled={page >= totalPages}
                    onClick={() => updateParam('page', page + 1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
