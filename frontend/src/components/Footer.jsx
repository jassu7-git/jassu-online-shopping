import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-logo" style={{ marginBottom: 14 }}>
              <span className="brand-mark">J</span>
              <span className="brand-text-wrap">
                <span className="brand-title">Jassu</span>
                <span className="brand-subtitle">Online Shopping</span>
              </span>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.65, maxWidth: 320 }}>
              India&apos;s modern destination for genuine electronics, mobiles, laptops, fashion, home
              living, beauty, grocery &amp; everyday essentials — delivered fast with 10-day easy returns.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, color: '#34d399', fontSize: '0.82rem', fontWeight: 600 }}>
              <ShieldCheck size={17} /> 100% Genuine Products &amp; Secure Checkout
            </div>
          </div>

          <div>
            <div className="footer-heading">Shop Categories</div>
            <ul className="footer-links">
              <li><Link to="/products?category=electronics">Electronics</Link></li>
              <li><Link to="/products?category=mobiles">Mobiles</Link></li>
              <li><Link to="/products?category=laptops">Laptops</Link></li>
              <li><Link to="/products?category=fashion-men">Fashion – Men</Link></li>
              <li><Link to="/products?category=fashion-women">Fashion – Women</Link></li>
              <li><Link to="/products?category=shoes">Shoes &amp; Watches</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Company &amp; Help</div>
            <ul className="footer-links">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/orders">Track My Order</Link></li>
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms &amp; Conditions</Link></li>
              <li><Link to="/products?todays_deal=true">Today&apos;s Deals</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Contact Information</div>
            <ul className="footer-links" style={{ gap: 11 }}>
              <li style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <MapPin size={16} style={{ flexShrink: 0, marginTop: 3, color: '#fbbf24' }} />
                <span>Jassu Commerce Pvt. Ltd., 4th Floor, MG Road, Bengaluru 560001, India</span>
              </li>
              <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Phone size={16} style={{ color: '#fbbf24' }} />
                <span>+91 1800-120-5277 (9 AM – 9 PM IST)</span>
              </li>
              <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Mail size={16} style={{ color: '#fbbf24' }} />
                <span>support@jassuonlineshopping.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Jassu Online Shopping. All rights reserved.</span>
          <span>Payments: UPI · Visa / Mastercard / RuPay (Sandbox) · Cash on Delivery</span>
        </div>
      </div>
    </footer>
  )
}
