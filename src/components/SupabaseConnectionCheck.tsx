import { useEffect, useState } from 'react'

type ConnectionStatus =
  | 'checking'
  | 'connected'
  | 'failed'

export default function SupabaseConnectionCheck() {
  const [status, setStatus] =
    useState<ConnectionStatus>('checking')

  useEffect(() => {
    let cancelled = false

    async function checkConnection() {
      try {
        const url =
          import.meta.env.VITE_SUPABASE_URL
        const key =
          import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

        const response = await fetch(
          `${url}/auth/v1/settings`,
          {
            headers: {
              apikey: key,
            },
          },
        )

        if (!response.ok) {
          throw new Error(
            `Supabase returned HTTP ${response.status}`,
          )
        }

        if (!cancelled) setStatus('connected')
      } catch (error) {
        console.error(
          'Supabase connection check failed:',
          error,
        )

        if (!cancelled) setStatus('failed')
      }
    }

    checkConnection()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mt-8 rounded-xl border border-[#CABFAA] bg-white p-5">
      <h2 className="font-semibold">
        Backend Connection
      </h2>

      <p className="mt-2 text-sm text-[#57606D]">
        {status === 'checking' &&
          'Checking Supabase connection...'}
        {status === 'connected' &&
          'Supabase Auth endpoint is reachable.'}
        {status === 'failed' &&
          'Connection check failed. Review the console and configuration.'}
      </p>
    </div>
  )
}
