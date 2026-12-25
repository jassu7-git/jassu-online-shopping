import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jassu_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('jassu_access_token')
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const { data } = await api.get('/auth/profile/')
      setUser(data)
      localStorage.setItem('jassu_user', JSON.stringify(data))
      return data
    } catch {
      localStorage.removeItem('jassu_access_token')
      localStorage.removeItem('jassu_refresh_token')
      localStorage.removeItem('jassu_user')
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login/', { email, password })
    localStorage.setItem('jassu_access_token', data.tokens.access)
    localStorage.setItem('jassu_refresh_token', data.tokens.refresh)
    localStorage.setItem('jassu_user', JSON.stringify(data.user))
    setUser(data.user)
    return data
  }

  const register = async (payload) => {
    const { data } = await api.post('/auth/register/', payload)
    localStorage.setItem('jassu_access_token', data.tokens.access)
    localStorage.setItem('jassu_refresh_token', data.tokens.refresh)
    localStorage.setItem('jassu_user', JSON.stringify(data.user))
    setUser(data.user)
    return data
  }

  const logout = async () => {
    const refresh = localStorage.getItem('jassu_refresh_token')
    try {
      await api.post('/auth/logout/', { refresh })
    } catch {
      // ignore
    }
    localStorage.removeItem('jassu_access_token')
    localStorage.removeItem('jassu_refresh_token')
    localStorage.removeItem('jassu_user')
    setUser(null)
  }

  const updateUserState = (updatedUser) => {
    setUser(updatedUser)
    localStorage.setItem('jassu_user', JSON.stringify(updatedUser))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin: !!user?.is_staff,
        login,
        register,
        logout,
        refreshProfile,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
