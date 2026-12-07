import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'

// undefined는 Firebase가 아직 로그인 상태를 알려 주지 않은 상태입니다.
export const AuthContext = createContext<User | null | undefined>(undefined)

export function useCurrentUser() {
  return useContext(AuthContext)
}
