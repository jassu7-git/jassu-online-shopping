import { useEffect, useState } from 'react'
import { Lock, MapPin, Plus, Trash2, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import api, { extractErrorMessage } from '../services/api'

const EMPTY_ADDR = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  landmark: '',
  city: '',
  state: '',
  postal_code: '',
  address_type: 'home',
  is_default: false,
}

export default function ProfilePage() {
  const { user, updateUserState } = useAuth()
  const { addToast } = useStore()
  const [tab, setTab] = useState('profile')
  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.profile?.phone || '',
    gender: user?.profile?.gender || '',
    date_of_birth: user?.profile?.date_of_birth || '',
    newsletter_opt_in: user?.profile?.newsletter_opt_in ?? true,
  })
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [addresses, setAddresses] = useState([])
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR)

  const loadAddresses = () => {
    api.get('/auth/addresses/').then((r) => setAddresses(r.data || [])).catch(() => {})
  }

  useEffect(() => {
    loadAddresses()
  }, [])

  const handleProfileSave = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...profileForm, date_of_birth: profileForm.date_of_birth || null }
      const { data } = await api.put('/auth/profile/', payload)
      updateUserState(data.user)
      addToast(data.message)
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleChangePwd = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/auth/change-password/', pwdForm)
      localStorage.setItem('jassu_access_token', data.tokens.access)
      localStorage.setItem('jassu_refresh_token', data.tokens.refresh)
      setPwdForm({ current_password: '', new_password: '', confirm_password: '' })
      addToast(data.message)
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleAddAddr = async (e) => {
    e.preventDefault()
    try {
      await api.post('/auth/addresses/', addrForm)
      addToast('Address added!')
      setAddrForm(EMPTY_ADDR)
      setShowAddrForm(false)
      loadAddresses()
    } catch (err) {
      addToast(extractErrorMessage(err), 'error')
    }
  }

  const handleSetDefault = async (id) => {
    await api.post(`/auth/addresses/${id}/set_default/`)
    loadAddresses()
    addToast('Default address updated.')
  }

  const handleDeleteAddr = async (id) => {
    if (!window.confirm('Delete this address?')) return
    await api.delete(`/auth/addresses/${id}/`)
    loadAddresses()
    addToast('Address removed.', 'info')
  }

  return (
    <div className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <h1 style={{ fontSize: '1.7rem', fontWeight: 800, marginBottom: 18 }}>My Account</h1>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <button type="button" className={`btn ${tab === 'profile' ? 'btn-navy' : 'btn-outline'}`} onClick={() => setTab('profile')}>
          <User size={16} /> Profile Details
        </button>
        <button type="button" className={`btn ${tab === 'addresses' ? 'btn-navy' : 'btn-outline'}`} onClick={() => setTab('addresses')}>
          <MapPin size={16} /> Saved Addresses ({addresses.length})
        </button>
        <button type="button" className={`btn ${tab === 'password' ? 'btn-navy' : 'btn-outline'}`} onClick={() => setTab('password')}>
          <Lock size={16} /> Change Password
        </button>
      </div>

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 680 }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 16 }}>Edit Personal Information</h2>
          <form onSubmit={handleProfileSave}>
            <div className="form-grid">
              <div className="form-field">
                <label>First Name</label>
                <input className="input" value={profileForm.first_name} onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Last Name</label>
                <input className="input" value={profileForm.last_name} onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Email (read-only)</label>
                <input className="input" value={user?.email || ''} disabled style={{ background: '#f1f5f9' }} />
              </div>
              <div className="form-field">
                <label>Phone</label>
                <input className="input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Gender</label>
                <select className="select" value={profileForm.gender} onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}>
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not">Prefer not to say</option>
                </select>
              </div>
              <div className="form-field">
                <label>Date of Birth</label>
                <input className="input" type="date" value={profileForm.date_of_birth || ''} onChange={(e) => setProfileForm({ ...profileForm, date_of_birth: e.target.value })} />
              </div>
            </div>
            <label className="filter-option" style={{ marginBottom: 16 }}>
              <input type="checkbox" checked={profileForm.newsletter_opt_in} onChange={(e) => setProfileForm({ ...profileForm, newsletter_opt_in: e.target.checked })} />
              Receive exclusive offers &amp; flash deal notifications
            </label>
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>
        </div>
      )}

      {tab === 'addresses' && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <button type="button" className="btn btn-primary" onClick={() => setShowAddrForm((v) => !v)}>
              <Plus size={16} /> {showAddrForm ? 'Close Form' : 'Add New Address'}
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleAddAddr} className="card" style={{ marginBottom: 18, maxWidth: 680 }}>
              <h3 style={{ marginBottom: 14 }}>New Address</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label>Full Name</label>
                  <input className="input" required value={addrForm.full_name} onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Phone</label>
                  <input className="input" required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-field">
                <label>Address Line 1</label>
                <input className="input" required value={addrForm.address_line1} onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Address Line 2</label>
                <input className="input" value={addrForm.address_line2} onChange={(e) => setAddrForm({ ...addrForm, address_line2: e.target.value })} />
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label>City</label>
                  <input className="input" required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>State</label>
                  <input className="input" required value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>PIN Code</label>
                  <input className="input" required value={addrForm.postal_code} onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Type</label>
                  <select className="select" value={addrForm.address_type} onChange={(e) => setAddrForm({ ...addrForm, address_type: e.target.value })}>
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-navy">Save Address</button>
            </form>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {addresses.map((a) => (
              <div key={a.id} className="card">
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <strong>{a.full_name}</strong>
                  <span className="badge badge-slate" style={{ textTransform: 'uppercase' }}>{a.address_type}</span>
                  {a.is_default && <span className="badge badge-green">Default</span>}
                </div>
                <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5, marginBottom: 12 }}>
                  {a.address_line1}{a.address_line2 ? `, ${a.address_line2}` : ''}<br />
                  {a.city}, {a.state} - {a.postal_code}<br />
                  Phone: {a.phone}
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {!a.is_default && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSetDefault(a.id)}>
                      Set Default
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#e11d48' }} onClick={() => handleDeleteAddr(a.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'password' && (
        <div className="card" style={{ maxWidth: 480 }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 14 }}>Update Password</h2>
          <form onSubmit={handleChangePwd}>
            <div className="form-field">
              <label>Current Password</label>
              <input className="input" type="password" required value={pwdForm.current_password} onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })} />
            </div>
            <div className="form-field">
              <label>New Password</label>
              <input className="input" type="password" required value={pwdForm.new_password} onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Confirm New Password</label>
              <input className="input" type="password" required value={pwdForm.confirm_password} onChange={(e) => setPwdForm({ ...pwdForm, confirm_password: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Update Password</button>
          </form>
        </div>
      )}
    </div>
  )
}
