import { useEffect, useState } from 'react'
import type { ProblemSet } from '../../domain/problemSet/problemSet.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

// 문제집 상세 화면과 수정 화면이 같은 방식으로 문제집 하나를 불러옵니다.
export function useProblemSet(setId: string | undefined) {
  const user = useCurrentUser()
  const [problemSet, setProblemSet] = useState<ProblemSet | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user || !setId) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    createStudyFacade(user.uid)
      .getProblemSet(setId)
      .then((result) => {
        if (!ignore) {
          setProblemSet(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(`문제집을 불러오지 못했습니다. ${getErrorMessage(error)}`)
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
  }, [user, setId])

  return { problemSet, loading, errorMessage }
}
