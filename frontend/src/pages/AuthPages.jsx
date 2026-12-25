import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, Lock, Mail, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'

export function LoginPage() {
  const { login } = useAuth()
  const { addToast } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await login(form.email, form.password)
      addToast(`Welcome back, ${data.user.first_name || data.user.username}!`)
      const target = location.state?.from || (data.user.is_staff ? '/admin' : '/')
      navigate(target, { replace: true })
    } catch (err) {
      addToast(extractErrorMessage(err, 'Invalid email or password.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div className="brand-mark" style={{ margin: '0 auto 10px', width: 46, height: 46, fontSize: '1.45rem' }}>J</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Sign In to Jassu</h1>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginTop: 4 }}>Access your orders, wishlist &amp; fast checkout</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Email or Username</label>
            <input
              className="input"
              required
              placeholder="rahul@jassushop.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Password</label>
              <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <input
              className="input"
              type="password"
              required
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            <Lock size={16} /> {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 18, padding: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: '0.78rem', color: '#475569' }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Demo Accounts:</div>
          <div>Customer: <code>rahul@jassushop.com</code> / <code>Customer@123</code></div>
          <div>Admin: <code>admin@jassushop.com</code> / <code>Admin@12345</code></div>
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.88rem', marginTop: 18, color: '#475569' }}>
          New to Jassu Online Shopping?{' '}
          <Link to="/register" style={{ color: '#ea580c', fontWeight: 700 }}>Create Account</Link>
        </p>
      </div>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const { addToast } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await register(form)
      addToast(data.message || 'Account created!')
      navigate('/')
    } catch (err) {
      addToast(extractErrorMessage(err, 'Registration failed.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div className="brand-mark" style={{ margin: '0 auto 10px', width: 46, height: 46, fontSize: '1.45rem' }}>J</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Create Your Account</h1>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginTop: 4 }}>Join Jassu Online Shopping for exclusive deals</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>First Name</label>
              <input className="input" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Last Name</label>
              <input className="input" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            </div>
          </div>
          <div className="form-field">
            <label>Email Address</label>
            <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Phone Number (Optional)</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9876543210" />
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Password (min 8 chars)</label>
              <input className="input" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Confirm Password</label>
              <input className="input" type="password" required value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            <User size={16} /> {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.88rem', marginTop: 18, color: '#475569' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#ea580c', fontWeight: 700 }}>Sign In</Link>
        </p>
      </div>
    </div>
  )
}

export function ForgotPasswordPage() {
  const { addToast } = useStore()
  const [email, setEmail] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/auth/forgot-password/', { email })
      setResult(data)
      addToast('Password reset link generated.', 'info')
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Mail size={36} color="#ea580c" style={{ marginBottom: 8 }} />
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Forgot Password</h1>
          <p style={{ color: '#64748b', fontSize: '0.86rem', marginTop: 4 }}>
            Enter your account email and we&apos;ll send a reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Registered Email</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {result && (
          <div style={{ marginTop: 16, padding: 12, background: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: 10, fontSize: '0.82rem', color: '#065f46' }}>
            <p>{result.message}</p>
            {result.sandbox_reset_token && (
              <div style={{ marginTop: 8 }}>
                <strong>Sandbox Reset Link:</strong>{' '}
                <Link to={`/reset-password?token=${result.sandbox_reset_token}`} style={{ color: '#1d4ed8', fontWeight: 700, textDecoration: 'underline' }}>
                  Reset Password Now →
                </Link>
              </div>
            )}
          </div>
        )}

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.86rem' }}>
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 600 }}>← Back to Sign In</Link>
        </p>
      </div>
    </div>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { addToast } = useStore()
  const [form, setForm] = useState({
    token: params.get('token') || '',
    new_password: '',
    confirm_password: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/auth/reset-password/', form)
      addToast(data.message)
      navigate('/login')
    } catch (err) {
      addToast(extractErrorMessage(err, 'Invalid or expired token.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <KeyRound size={36} color="#1e3a8a" style={{ marginBottom: 8 }} />
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Reset Password</h1>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Reset Token</label>
            <input className="input" required value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
          </div>
          <div className="form-field">
            <label>New Password</label>
            <input className="input" type="password" required value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Confirm New Password</label>
            <input className="input" type="password" required value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Updating...' : 'Set New Password'}
          </button>
        </form>
      </div>
    </div>
  )
}
