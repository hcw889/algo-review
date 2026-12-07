import { useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from '../data/firebase/firebase.ts'
import { AuthContext } from './authContext.ts'

interface AuthProviderProps {
  children: ReactNode
}

function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
    })
    // 화면이 사라질 때 구독을 끊도록 해제 함수를 돌려줍니다.
    return unsubscribe
  }, [])

  return <AuthContext value={user}>{children}</AuthContext>
}

export default AuthProvider
