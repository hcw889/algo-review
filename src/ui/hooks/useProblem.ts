import { useEffect, useState } from 'react'
import type { Problem } from '../../domain/problem/problem.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

// 상세 화면과 수정 화면이 같은 방식으로 문제 하나를 불러옵니다.
export function useProblem(problemKey: string | undefined) {
  const user = useCurrentUser()
  const [problem, setProblem] = useState<Problem | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user || !problemKey) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    repositoryFactory
      .createProblemRepository(user.uid)
      .findByKey(problemKey)
      .then((result) => {
        if (!ignore) {
          setProblem(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(`문제를 불러오지 못했습니다. ${getErrorMessage(error)}`)
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false)
        }
      })
    return () => {
      ignore = true
    }
  }, [user, problemKey])

  // 기록을 저장한 뒤 화면을 바로 바꿀 수 있도록 setProblem도 돌려줍니다.
  return { problem, setProblem, loading, errorMessage }
}
