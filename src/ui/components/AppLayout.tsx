import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { signOut } from 'firebase/auth'
import FirebaseClient from '../../data/firebase/FirebaseClient.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import ConnectionBanner from './ConnectionBanner.tsx'
import NoticeBar from './NoticeBar.tsx'
import UndoBar from './UndoBar.tsx'

function AppLayout() {
  const user = useCurrentUser()
  const [errorMessage, setErrorMessage] = useState('')
  const [dataVersion, setDataVersion] = useState(0)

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
        <NavLink to="/sets">문제집</NavLink>
        <NavLink to="/stats">통계</NavLink>
        <NavLink to="/settings">설정</NavLink>
      </nav>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <ConnectionBanner />
      <UndoBar onUndone={() => setDataVersion((version) => version + 1)} />
      {/* 실행 취소한 뒤에는 key를 바꿔 지난 알림을 비우고, 화면 부분을 새로 그려 데이터를 다시 읽습니다. */}
      <NoticeBar key={`notices-${dataVersion}`} />
      <Outlet key={dataVersion} />
    </main>
  )
}

export default AppLayout
