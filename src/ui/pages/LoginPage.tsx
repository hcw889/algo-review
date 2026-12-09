import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { signInWithEmailAndPassword } from 'firebase/auth'
import FirebaseClient from '../../data/firebase/FirebaseClient.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (email.trim() === '' || password === '') {
      setErrorMessage('이메일과 비밀번호를 입력해 주세요.')
      return
    }

    setErrorMessage('')
    setSubmitting(true)
    try {
      // 성공하면 AuthProvider가 바뀐 로그인 상태를 받고, App이 홈 화면으로 보냅니다.
      await signInWithEmailAndPassword(FirebaseClient.getInstance().auth, email.trim(), password)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="app auth-page">
      <h1>알고리즘 문제 복습 관리</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h2>로그인</h2>
        <label>
          이메일
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>
        <label>
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>
        {errorMessage !== '' && (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="submit" disabled={submitting}>
          {submitting ? '로그인하는 중...' : '로그인'}
        </button>
      </form>
      <p className="auth-switch">
        계정이 없으신가요? <Link to="/signup">회원가입</Link>
      </p>
    </main>
  )
}

export default LoginPage
