import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingCart, Star, Zap } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatINR } from '../utils/format'

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const wishlisted = isWishlisted(product.id)
  const discountPct = Math.round(Number(product.discount_percentage || 0))
  const savings = Number(product.original_price || 0) - Number(product.selling_price || 0)

  const handleAddToCart = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setAdding(true)
    const defaultSize = product.available_sizes?.[0] || ''
    const defaultColor = product.available_colors?.[0] || ''
    const res = await addToCart(product.id, 1, defaultSize, defaultColor)
    setAdding(false)
    if (res.needsAuth) navigate('/login')
  }

  const handleWishlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    const res = await toggleWishlist(product.id)
    if (res.needsAuth) navigate('/login')
  }

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-img-box">
        {discountPct > 0 && <span className="product-discount-tag">{discountPct}% OFF</span>}
        {product.is_todays_deal && (
          <span className="product-deal-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Zap size={11} fill="currentColor" /> Deal of the Day
          </span>
        )}
        <button
          type="button"
          className={`wishlist-fab ${wishlisted ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          title={wishlisted ? 'Saved in wishlist' : 'Save to wishlist'}
        >
          <Heart size={17} fill={wishlisted ? '#e11d48' : 'none'} />
        </button>
        <img
          src={product.primary_image || 'https://placehold.co/600x600/0f172a/f8fafc?text=Jassu'}
          alt={product.name}
          loading="lazy"
        />
      </Link>

      <div className="product-body">
        <div className="product-brand">{product.brand_name}</div>
        <Link to={`/products/${product.id}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-rating-row">
          <span className="rating-pill">
            {Number(product.rating_avg || 0).toFixed(1)} <Star size={11} fill="#fff" />
          </span>
          <span className="rating-count">({product.review_count || 0})</span>
          {product.stock <= 5 && product.stock > 0 && (
            <span className="badge badge-amber" style={{ marginLeft: 'auto' }}>Only {product.stock} left</span>
          )}
        </div>

        <div className="product-price-row">
          <span className="price-selling">{formatINR(product.selling_price)}</span>
          {discountPct > 0 && (
            <>
              <span className="price-mrp">{formatINR(product.original_price)}</span>
              <span className="price-save">Save {formatINR(savings)}</span>
            </>
          )}
        </div>

        <div className="product-card-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm btn-block"
            onClick={handleAddToCart}
            disabled={adding || product.stock <= 0}
          >
            <ShoppingCart size={15} />
            {product.stock <= 0 ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}
