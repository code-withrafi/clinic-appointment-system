
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshProfile } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setBusy(true)

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

      if (loginError) throw loginError

      await refreshProfile()

      // Retrieve the originally requested route.
      const requestedPath = (
        location.state as {
          from?: { pathname?: string }
        } | null
      )?.from?.pathname

      // Prevent external or protocol-relative redirects.
      if (
        requestedPath &&
        requestedPath.startsWith('/') &&
        !requestedPath.startsWith('//')
      ) {
        navigate(requestedPath, { replace: true })
        return
      }

      // Retrieve the user's role.
      if (data.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle()

        if (profileError) throw profileError

        navigate(
          profile?.role === 'admin'
            ? '/admin'
            : '/patient/dashboard',
          { replace: true },
        )
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Welcome back</h1>

      <p className="mt-2 text-[#57606D]">
        Log in to manage your appointments.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-sm font-medium"
          >
            Email address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-[#CABFAA] px-4 py-3 outline-none focus:ring-2 focus:ring-[#A44829]"
            placeholder="Enter your email"
          />
        </div>

        {/* Password */}
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="block text-sm font-medium"
            >
              Password
            </label>

            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-[#A44829] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-[#CABFAA] px-4 py-3 outline-none focus:ring-2 focus:ring-[#A44829]"
            placeholder="Enter your password"
          />
        </div>

        {/* Error message */}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-[#A44829] px-4 py-3 font-semibold text-white transition hover:bg-[#87391F] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      {/* Registration link */}
      <p className="mt-6 text-sm text-[#57606D]">
        New to CarePoint?{' '}
        <Link
          to="/register"
          className="font-semibold text-[#A44829] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </section>
  )
}
