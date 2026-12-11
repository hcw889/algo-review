import { Navigate, Route, Routes } from 'react-router'
import AppLayout from '../ui/components/AppLayout.tsx'
import HomePage from '../ui/pages/HomePage.tsx'
import LoginPage from '../ui/pages/LoginPage.tsx'
import ProblemCreatePage from '../ui/pages/ProblemCreatePage.tsx'
import ProblemDetailPage from '../ui/pages/ProblemDetailPage.tsx'
import ProblemEditPage from '../ui/pages/ProblemEditPage.tsx'
import ProblemListPage from '../ui/pages/ProblemListPage.tsx'
import ProblemSetCreatePage from '../ui/pages/ProblemSetCreatePage.tsx'
import ProblemSetDetailPage from '../ui/pages/ProblemSetDetailPage.tsx'
import ProblemSetEditPage from '../ui/pages/ProblemSetEditPage.tsx'
import ProblemSetListPage from '../ui/pages/ProblemSetListPage.tsx'
import SettingsPage from '../ui/pages/SettingsPage.tsx'
import SignupPage from '../ui/pages/SignupPage.tsx'
import StatsPage from '../ui/pages/StatsPage.tsx'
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
      {/* 아래 화면은 모두 로그인해야 볼 수 있고, 공통 머리말과 메뉴를 함께 씁니다. */}
      <Route element={user ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/problems" element={<ProblemListPage />} />
        <Route path="/problems/new" element={<ProblemCreatePage />} />
        <Route path="/problems/:problemKey" element={<ProblemDetailPage />} />
        <Route path="/problems/:problemKey/edit" element={<ProblemEditPage />} />
        <Route path="/sets" element={<ProblemSetListPage />} />
        <Route path="/sets/new" element={<ProblemSetCreatePage />} />
        <Route path="/sets/:setId" element={<ProblemSetDetailPage />} />
        <Route path="/sets/:setId/edit" element={<ProblemSetEditPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
