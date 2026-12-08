import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase'

function SignUp() {
  // "State" is what the page remembers while you use it
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    setLoading(true)
    setMessage('')

    const { data, error } = await supabase.auth.signUp({ email, password })

    if (error) setMessage(error.message)
    else if (data.session) setMessage('Account created. You are logged in.')
    else setMessage('Check your email to confirm your account.')

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Create an account</h1>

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
        Password (at least 6 characters)
        <input
          type="password"
          required
          minLength={6}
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
        {loading ? 'Creating...' : 'Sign up'}
      </button>

      {message && <p role="status">{message}</p>}
    </form>
  )
}

export default SignUp
