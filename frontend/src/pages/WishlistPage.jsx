import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Star, Trash2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatINR } from '../utils/format'

export default function WishlistPage() {
  const { wishlist, toggleWishlist, moveWishlistToCart } = useStore()

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="container" style={{ padding: '56px 20px' }}>
        <div className="empty-state">
          <Heart size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
          <h2 style={{ color: '#0f172a', marginBottom: 8 }}>Your Wishlist is Empty</h2>
          <p style={{ marginBottom: 20 }}>Tap the heart icon on any product to save it here for later.</p>
          <Link to="/products" className="btn btn-primary btn-lg">
            Explore Products
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <h1 style={{ fontSize: '1.7rem', fontWeight: 800, marginBottom: 18 }}>
        My Wishlist ({wishlist.length})
      </h1>
      <div className="products-grid">
        {wishlist.map(({ id, product }) => (
          <article key={id} className="product-card">
            <Link to={`/products/${product.id}`} className="product-img-box">
              {Number(product.discount_percentage) > 0 && (
                <span className="product-discount-tag">{Math.round(product.discount_percentage)}% OFF</span>
              )}
              <img src={product.primary_image} alt={product.name} />
            </Link>
            <div className="product-body">
              <div className="product-brand">{product.brand_name}</div>
              <Link to={`/products/${product.id}`} className="product-title">{product.name}</Link>
              <div className="product-rating-row">
                <span className="rating-pill">
                  {Number(product.rating_avg || 0).toFixed(1)} <Star size={11} fill="#fff" />
                </span>
                <span className="rating-count">({product.review_count})</span>
              </div>
              <div className="product-price-row">
                <span className="price-selling">{formatINR(product.selling_price)}</span>
                {Number(product.discount_percentage) > 0 && (
                  <span className="price-mrp">{formatINR(product.original_price)}</span>
                )}
              </div>
              <div className="product-card-actions" style={{ flexDirection: 'column' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-block"
                  disabled={product.stock <= 0}
                  onClick={() => moveWishlistToCart(product.id)}
                >
                  <ShoppingCart size={15} /> {product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-block"
                  onClick={() => toggleWishlist(product.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
