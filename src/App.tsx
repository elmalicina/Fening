import { Link, Route, Routes } from 'react-router'
import SignUp from './pages/SignUp.tsx'

function App() {
  return (
    <main className="mx-auto max-w-sm p-4">
      <Routes>
        <Route
          path="/"
          element={
            <>
              <h1 className="text-2xl font-bold">Fening</h1>
              <Link to="/signup" className="underline">
                Create an account
              </Link>
            </>
          }
        />
        <Route path="/signup" element={<SignUp />} />
      </Routes>
    </main>
  )
}

export default App
