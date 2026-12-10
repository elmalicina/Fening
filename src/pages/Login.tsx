import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    // Supabase saves the session in the browser by itself
    if (error) {
      setMessage(error.message)
      setLoading(false)
    } else {
      navigate('/') // go to the home page, which shows who is logged in
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Log in</h1>

      <label className="flex flex-col">
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded border p-2"
        />
      </label>

      <label className="flex flex-col">
        Password
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded border p-2"
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        {loading ? 'Logging in...' : 'Log in'}
      </button>

      {message && <p role="status">{message}</p>}
    </form>
  )
}

export default Login
