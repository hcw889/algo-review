import { Navigate, Route, Routes } from 'react-router'
import HomePage from '../ui/pages/HomePage.tsx'
import LoginPage from '../ui/pages/LoginPage.tsx'
import SignupPage from '../ui/pages/SignupPage.tsx'
import { useCurrentUser } from './authContext.ts'

function App() {
  const user = useCurrentUser()

  if (user === undefined) {
    return (
      <main className="app">
        <p className="status">로그인 상태를 확인하고 있습니다...</p>
      </main>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/signup" element={user ? <Navigate to="/" replace /> : <SignupPage />} />
      <Route path="/" element={user ? <HomePage user={user} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
