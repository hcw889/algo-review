import { useState } from 'react'
import { signOut, type User } from 'firebase/auth'
import { auth } from '../../data/firebase/firebase.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'

interface HomePageProps {
  user: User
}

function HomePage({ user }: HomePageProps) {
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogout() {
    try {
      await signOut(auth)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>알고리즘 문제 복습 관리</h1>
        <div className="user-menu">
          <span>{user.email}</span>
          <button type="button" onClick={handleLogout}>
            로그아웃
          </button>
        </div>
      </header>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <p>오늘 복습할 문제 목록은 다음 단계에서 만듭니다.</p>
    </main>
  )
}

export default HomePage
