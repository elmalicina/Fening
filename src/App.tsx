import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.tsx'
import RequireAdmin from './components/RequireAdmin.tsx'
import RequireLogin from './components/RequireLogin.tsx'
import Admin from './pages/Admin.tsx'
import AdminPrice from './pages/AdminPrice.tsx'
import Compare from './pages/Compare.tsx'
import ForgotPassword from './pages/ForgotPassword.tsx'
import GuestList from './pages/GuestList.tsx'
import Home from './pages/Home.tsx'
import Login from './pages/Login.tsx'
import MyLists from './pages/MyLists.tsx'
import MySubmissions from './pages/MySubmissions.tsx'
import NamedList from './pages/NamedList.tsx'
import Profile from './pages/Profile.tsx'
import ResetPassword from './pages/ResetPassword.tsx'
import Scan from './pages/Scan.tsx'
import Search from './pages/Search.tsx'
import SignUp from './pages/SignUp.tsx'
import SubmitNewProduct from './pages/SubmitNewProduct.tsx'
import SubmitPrice from './pages/SubmitPrice.tsx'
import SubmitReceipt from './pages/SubmitReceipt.tsx'

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/search" element={<Search />} />
        <Route path="/list" element={<GuestList />} />
        {/* open to Guests too: creating a list asks them to log in */}
        <Route path="/lists" element={<MyLists />} />
        <Route
          path="/lists/:id"
          element={
            <RequireLogin message="requireLogin.list">
              <NamedList />
            </RequireLogin>
          }
        />
        <Route path="/compare" element={<Compare />} />
        {/* ticket 14: price submissions are for logged-in Users only */}
        <Route
          path="/submit"
          element={
            <RequireLogin message="requireLogin.submitPrice">
              <SubmitPrice />
            </RequireLogin>
          }
        />
        {/* ticket 15: a Product that is not in Fening yet */}
        <Route
          path="/submit/new"
          element={
            <RequireLogin message="requireLogin.newProduct">
              <SubmitNewProduct />
            </RequireLogin>
          }
        />
        {/* ticket 17: several prices from one receipt, with a photo */}
        <Route
          path="/submit/receipt"
          element={
            <RequireLogin message="requireLogin.receipt">
              <SubmitReceipt />
            </RequireLogin>
          }
        />
        {/* barcode and scan: a photo of a barcode shows the prices (logged-in Users only) */}
        <Route
          path="/scan"
          element={
            <RequireLogin message="requireLogin.scan">
              <Scan />
            </RequireLogin>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireLogin message="requireLogin.profile">
              <Profile />
            </RequireLogin>
          }
        />
        <Route
          path="/submissions"
          element={
            <RequireLogin message="requireLogin.submissions">
              <MySubmissions />
            </RequireLogin>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
        {/* ticket 16: Admins enter or correct a price directly */}
        <Route
          path="/admin/price"
          element={
            <RequireAdmin>
              <AdminPrice />
            </RequireAdmin>
          }
        />
      </Routes>
    </AppLayout>
  )
}

export default App
