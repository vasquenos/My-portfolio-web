import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminLogin() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch(`${API_URL}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Giriş başarısız')
        return
      }
      localStorage.setItem('admin_token', data.token)
      navigate('/admin/upload')
    } catch {
      setError('Sunucuya bağlanılamadı')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-graphite border border-graphite-2 rounded-xl p-8"
      >
        <h1 className="text-xl font-semibold mb-6">Admin Girişi</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Şifre"
          className="w-full bg-ink border border-graphite-2 rounded-lg px-4 py-2.5 mb-4 outline-none focus:border-phosphor/50 transition-colors"
        />
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
        <button
          type="submit"
          className="w-full bg-phosphor text-ink font-medium py-2.5 rounded-lg hover:shadow-phosphor transition-all duration-300"
        >
          Giriş Yap
        </button>
      </form>
    </div>
  )
}

export default AdminLogin