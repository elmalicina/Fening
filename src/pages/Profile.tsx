// The Profile page: who is logged in, change the username, log out.
// (A profile picture is not part of it.)
import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { displayName } from '../lib/displayName'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { validateUsername } from '../lib/validation'

function Profile() {
  const session = useSession()
  const user = session?.user
  if (!user) return null // RequireLogin in App.tsx shows the "log in" message instead

  // The page is remembered per account (key), so a new login starts fresh
  return <ProfileContent key={user.id} user={user} />
}

type User = NonNullable<ReturnType<typeof useSession>>['user']

function ProfileContent({ user }: { user: User }) {
  const navigate = useNavigate()
  const saved = typeof user.user_metadata?.username === 'string' ? user.user_metadata.username : ''
  const [username, setUsername] = useState(saved)
  const [loading, setLoading] = useState(false)
  const [touched, setTouched] = useState(false) // true after the first key press
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null)

  // shown while typing, like on the sign-up page
  const usernameError = validateUsername(username)
  const unchanged = username.trim() === saved

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    if (usernameError || unchanged) return

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ data: { username: username.trim() } })
    setLoading(false)

    if (error) setMessage({ text: 'Couldn’t save the username. Try again.', failed: true })
    else setMessage({ text: 'Username saved.', failed: false })
  }

  async function handleLogOut() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">Profile</h1>
        <p className="mt-1 text-muted">
          Logged in as <span className="font-medium text-navy">{displayName(user)}</span>
        </p>
        {user.email && <p className="text-sm text-muted break-all">{user.email}</p>}
      </div>

      <form noValidate onSubmit={handleSave} className="flex flex-col gap-4">
        <h2 className="text-lg">Change username</h2>
        <TextField
          label="Username"
          autoComplete="nickname"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value)
            setTouched(true)
            setMessage(null)
          }}
          errors={touched && usernameError ? [usernameError] : []}
        />
        <Button type="submit" disabled={loading || !!usernameError || unchanged}>
          {loading ? 'Saving…' : 'Save username'}
        </Button>
        {message && (
          <p role={message.failed ? 'alert' : 'status'} className={message.failed ? 'text-danger' : 'text-muted'}>
            {message.text}
          </p>
        )}
      </form>

      <div className="border-t border-line pt-6">
        <Button type="button" variant="secondary" onClick={handleLogOut}>
          Log out
        </Button>
      </div>
    </div>
  )
}

export default Profile
