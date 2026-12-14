import { Link, Route, Routes } from 'react-router'
import { supabase } from './lib/supabase'
import { useSession } from './lib/useSession'
import RequireAdmin from './components/RequireAdmin.tsx'
import Admin from './pages/Admin.tsx'
import GuestList from './pages/GuestList.tsx'
import Login from './pages/Login.tsx'
import Search from './pages/Search.tsx'
import SignUp from './pages/SignUp.tsx'

function Home() {
  const session = useSession()

  return (
    <>
      <h1 className="text-2xl font-bold">Fening</h1>

      <nav className="flex flex-col gap-1">
        <Link to="/search" className="underline">
          Search products
        </Link>
        <Link to="/list" className="underline">
          My shopping list
        </Link>
      </nav>

      {/* undefined = still checking: show nothing so the links don't flash */}
      {session === undefined ? null : session ? (
        <div className="flex flex-col items-start gap-2">
          <p>Logged in as {session.user.email}</p>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="rounded bg-black p-2 text-white"
          >
            Log out
          </button>
        </div>
      ) : (
        <nav className="flex flex-col gap-1">
          <Link to="/signup" className="underline">
            Create an account
          </Link>
          <Link to="/login" className="underline">
            Log in
          </Link>
        </nav>
      )}
    </>
  )
}

function App() {
  return (
    <main className="mx-auto max-w-sm p-4">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/search" element={<Search />} />
        <Route path="/list" element={<GuestList />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
      </Routes>
    </main>
  )
}

export default App
