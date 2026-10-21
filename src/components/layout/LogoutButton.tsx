import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function LogoutButton() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')

    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log out.')
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        className="rounded-lg border border-[#CABFAA] px-4 py-2 text-sm font-semibold hover:bg-[#D5E6E4]"
      >
        Log out
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  )
}
