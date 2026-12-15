import { Link, Route, Routes } from 'react-router'
import { buttonClass } from './lib/buttonClass'
import { supabase } from './lib/supabase'
import { useSession } from './lib/useSession'
import AppLayout from './components/AppLayout.tsx'
import Button from './components/Button.tsx'
import RequireAdmin from './components/RequireAdmin.tsx'
import RequireLogin from './components/RequireLogin.tsx'
import Admin from './pages/Admin.tsx'
import Compare from './pages/Compare.tsx'
import GuestList from './pages/GuestList.tsx'
import Login from './pages/Login.tsx'
import MyLists from './pages/MyLists.tsx'
import NamedList from './pages/NamedList.tsx'
import Search from './pages/Search.tsx'
import SignUp from './pages/SignUp.tsx'

// The three steps of Fening, shown on the navy "display" panel
const STEPS = [
  { number: '01', title: 'Build your list', text: 'Pick exact products. Prices stay hidden while you choose.' },
  { number: '02', title: 'Compare stores', text: 'See the total for your whole list at each supermarket.' },
  { number: '03', title: 'Shop where it’s cheapest', text: 'Missing items are shown, never counted as free.' },
]

function Home() {
  const session = useSession()

  return (
    // one column on phones, two columns side by side on desktop (lg)
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
      <section>
        <h1 className="text-3xl leading-tight sm:text-4xl lg:text-5xl">
          Find the cheapest supermarket for your whole shopping list.
        </h1>
        <p className="mt-4 max-w-prose text-lg text-muted">
          Fening compares grocery prices across supermarkets in Bosnia and
          Herzegovina, so you know where to shop before you leave home.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/search" className={buttonClass('primary')}>
            Search products
          </Link>
          {/* Users have named lists; Guests have the one list in the browser */}
          <Link to={session ? '/lists' : '/list'} className={buttonClass('secondary')}>
            {session ? 'My lists' : 'My shopping list'}
          </Link>
        </div>

        {/* undefined = still checking: show nothing so the links don't flash */}
        {session === undefined ? null : session ? (
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <p className="text-muted">
              Logged in as <span className="font-medium text-navy">{session.user.email}</span>
            </p>
            <Button variant="secondary" type="button" onClick={() => supabase.auth.signOut()}>
              Log out
            </Button>
          </div>
        ) : (
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <Link to="/signup" className={buttonClass('secondary')}>
              Create an account
            </Link>
            <Link to="/login" className="font-semibold text-blue hover:underline">
              Log in
            </Link>
          </div>
        )}
      </section>

      {/* The navy panel works like the display of a shop scale */}
      <section aria-labelledby="how-it-works" className="rounded-xl bg-navy p-6 text-white sm:p-8">
        <h2 id="how-it-works" className="text-sm font-medium tracking-wide text-navy-soft uppercase">
          How it works
        </h2>
        <ol className="mt-4 divide-y divide-white/15">
          {STEPS.map((step) => (
            <li key={step.number} className="flex gap-4 py-4">
              <span className="font-price text-2xl font-semibold text-blue-light" aria-hidden="true">
                {step.number}
              </span>
              <div>
                <p className="font-heading text-lg font-semibold">{step.title}</p>
                <p className="text-navy-soft">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/search" element={<Search />} />
        <Route path="/list" element={<GuestList />} />
        {/* open to Guests too: creating a list asks them to log in */}
        <Route path="/lists" element={<MyLists />} />
        <Route
          path="/lists/:id"
          element={
            <RequireLogin message="Log in to see this list.">
              <NamedList />
            </RequireLogin>
          }
        />
        <Route path="/compare" element={<Compare />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
      </Routes>
    </AppLayout>
  )
}

export default App
