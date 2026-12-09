import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { signOut } from 'firebase/auth'
import FirebaseClient from '../../data/firebase/FirebaseClient.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

function AppLayout() {
  const user = useCurrentUser()
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogout() {
    try {
      await signOut(FirebaseClient.getInstance().auth)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>알고리즘 문제 복습 관리</h1>
        <div className="user-menu">
          <span>{user?.email}</span>
          <button type="button" onClick={handleLogout}>
            로그아웃
          </button>
        </div>
      </header>
      <nav className="app-nav">
        <NavLink to="/" end>
          오늘의 복습
        </NavLink>
        <NavLink to="/problems" end>
          문제 목록
        </NavLink>
        <NavLink to="/problems/new">문제 등록</NavLink>
        <NavLink to="/settings">설정</NavLink>
      </nav>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <Outlet />
    </main>
  )
}

export default AppLayout
