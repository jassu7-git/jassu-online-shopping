import { useState } from 'react'
import { Mail, MapPin, Phone, ShieldCheck, Truck, Users } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'

export function AboutPage() {
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 56, maxWidth: 960 }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 10 }}>About Jassu Online Shopping</h1>
      <p style={{ fontSize: '1rem', color: '#475569', lineHeight: 1.7, marginBottom: 24 }}>
        Founded with a vision to deliver an effortless, trustworthy, and modern shopping experience across India,
        <strong> Jassu Online Shopping</strong> brings together 12 major categories — from flagship electronics,
        smartphones, and laptops to fashion, footwear, watches, home appliances, furniture, beauty, grocery, and accessories.
      </p>
      <div className="trust-strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="trust-card">
          <div className="trust-icon"><ShieldCheck size={22} /></div>
          <div>
            <div className="trust-title">100% Authentic</div>
            <div className="trust-desc">Direct brand partnerships &amp; sealed warranty</div>
          </div>
        </div>
        <div className="trust-card">
          <div className="trust-icon"><Truck size={22} /></div>
          <div>
            <div className="trust-title">Pan-India Shipping</div>
            <div className="trust-desc">Fast tracked delivery to 19,000+ PIN codes</div>
          </div>
        </div>
        <div className="trust-card">
          <div className="trust-icon"><Users size={22} /></div>
          <div>
            <div className="trust-title">Customer First</div>
            <div className="trust-desc">10-day easy returns &amp; responsive support</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ContactPage() {
  const { addToast } = useStore()
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      await api.post('/contact/', form)
      addToast('Message sent! Our support team will reply within 24 hours.')
      setForm({ name: '', email: '', phone: '', subject: '', message: '' })
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 56 }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>Contact Us</h1>
      <p style={{ color: '#64748b', marginBottom: 24 }}>Have a question about an order, return, or product? Reach out anytime.</p>
      <div className="split-layout">
        <form onSubmit={handleSubmit} className="card">
          <div className="form-grid">
            <div className="form-field">
              <label>Full Name</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Phone (Optional)</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Subject</label>
              <input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
          </div>
          <div className="form-field">
            <label>Message</label>
            <textarea className="textarea" rows={5} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Customer Support Office</h3>
          <div style={{ display: 'flex', gap: 10 }}>
            <MapPin size={19} color="#ea580c" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.9rem', color: '#475569' }}>
              Jassu Commerce Pvt. Ltd.<br />4th Floor, MG Road<br />Bengaluru 560001, Karnataka, India
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Phone size={18} color="#ea580c" />
            <span style={{ fontSize: '0.9rem', color: '#475569' }}>+91 1800-120-5277</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Mail size={18} color="#ea580c" />
            <span style={{ fontSize: '0.9rem', color: '#475569' }}>support@jassuonlineshopping.com</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function PrivacyPolicyPage() {
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 56, maxWidth: 880 }}>
      <div className="card" style={{ lineHeight: 1.75, color: '#334155' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>Privacy Policy</h1>
        <p style={{ marginBottom: 12 }}>
          Jassu Online Shopping respects your privacy and protects your personal data using industry-standard security practices.
        </p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>1. Information We Collect</h3>
        <p>Account details (name, email, phone), saved shipping addresses, order history, and product reviews to fulfill orders and improve recommendations.</p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>2. Payment Security</h3>
        <p>We never store full credit/debit card numbers or CVV codes. Only masked card references (brand + last 4 digits) and sandbox transaction IDs are retained for receipt and refund verification.</p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>3. Data Control</h3>
        <p>You can update your profile, addresses, or newsletter preferences anytime from your account settings.</p>
      </div>
    </div>
  )
}

export function TermsPage() {
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 56, maxWidth: 880 }}>
      <div className="card" style={{ lineHeight: 1.75, color: '#334155' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>Terms &amp; Conditions</h1>
        <p style={{ marginBottom: 12 }}>
          By accessing Jassu Online Shopping, you agree to these terms governing purchases, shipping, returns, and account usage.
        </p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>1. Pricing &amp; Availability</h3>
        <p>All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Inventory is validated live during cart updates and checkout.</p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>2. Cancellations &amp; Returns</h3>
        <p>Orders may be cancelled before shipping. Delivered items qualify for return requests within 10 days of delivery in original condition.</p>
        <h3 style={{ color: '#0f172a', margin: '16px 0 6px' }}>3. Sandbox Payments</h3>
        <p>UPI and Card payments in this environment operate in test/sandbox mode for demonstration and portfolio evaluation.</p>
      </div>
    </div>
  )
}
