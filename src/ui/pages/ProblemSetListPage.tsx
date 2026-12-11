import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import type { ProblemSetLists } from '../../services/StudyFacade.ts'
import ProblemSetList from '../components/ProblemSetList.tsx'

function ProblemSetListPage() {
  const user = useCurrentUser()
  const [lists, setLists] = useState<ProblemSetLists | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    createStudyFacade(user.uid)
      .getProblemSets()
      .then((result) => {
        if (!ignore) {
          setLists(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(getErrorMessage(error))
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
  }, [user])

  return (
    <section>
      <h2>문제집</h2>
      <div className="form-actions page-actions">
        <Link to="/sets/new" className="button-link">
          새 문제집 만들기
        </Link>
      </div>
      {loading && <p className="status">문제집을 불러오고 있습니다...</p>}
      {errorMessage !== '' && (
        <p className="error" role="alert">
          문제집을 불러오지 못했습니다. {errorMessage}
        </p>
      )}
      {lists && (
        <>
          <h3>내 문제집</h3>
          {lists.mine.length === 0 ? (
            <p className="empty">만든 문제집이 없습니다.</p>
          ) : (
            <ProblemSetList problemSets={lists.mine} />
          )}
          <h3 className="section-title">다른 사용자의 공개 문제집</h3>
          {lists.shared.length === 0 ? (
            <p className="empty">다른 사용자가 공개한 문제집이 없습니다.</p>
          ) : (
            <ProblemSetList problemSets={lists.shared} />
          )}
        </>
      )}
    </section>
  )
}

export default ProblemSetListPage
