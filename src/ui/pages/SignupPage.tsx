import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import FirebaseClient from '../../data/firebase/FirebaseClient.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'

// Firebase Authentication의 기본 최소 비밀번호 길이와 맞춥니다.
const MIN_PASSWORD_LENGTH = 6

function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordCheck, setPasswordCheck] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validate(): string {
    if (email.trim() === '' || password === '') {
      return '이메일과 비밀번호를 입력해 주세요.'
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다.`
    }
    if (password !== passwordCheck) {
      return '비밀번호 확인이 일치하지 않습니다.'
    }
    return ''
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = validate()
    if (message !== '') {
      setErrorMessage(message)
      return
    }

    setErrorMessage('')
    setSubmitting(true)
    try {
      // 가입에 성공하면 Firebase가 바로 로그인 상태로 바꾸므로 App이 홈 화면으로 보냅니다.
      await createUserWithEmailAndPassword(FirebaseClient.getInstance().auth, email.trim(), password)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="app auth-page">
      <h1>알고리즘 문제 복습 관리</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h2>회원가입</h2>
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
          비밀번호 ({MIN_PASSWORD_LENGTH}자 이상)
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        <label>
          비밀번호 확인
          <input
            type="password"
            value={passwordCheck}
            onChange={(event) => setPasswordCheck(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        {errorMessage !== '' && (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="submit" disabled={submitting}>
          {submitting ? '가입하는 중...' : '가입하기'}
        </button>
      </form>
      <p className="auth-switch">
        이미 계정이 있으신가요? <Link to="/login">로그인</Link>
      </p>
    </main>
  )
}

export default SignupPage
