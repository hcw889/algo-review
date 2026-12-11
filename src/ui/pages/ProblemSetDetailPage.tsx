import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PLATFORM_LABELS } from '../../domain/problem/problem.ts'
import { isOwnedBy, setItemKey } from '../../domain/problemSet/problemSet.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import { useProblemSet } from '../hooks/useProblemSet.ts'
import VisibilityBadge from '../components/VisibilityBadge.tsx'

function ProblemSetDetailPage() {
  const user = useCurrentUser()
  const { setId } = useParams()
  const navigate = useNavigate()
  const { problemSet, loading, errorMessage } = useProblemSet(setId)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function handleDelete() {
    if (!user || !problemSet) {
      return
    }
    setDeleteError('')
    setDeleting(true)
    try {
      const message = await createStudyFacade(user.uid).deleteProblemSet(problemSet)
      if (message !== '') {
        setDeleteError(message)
        setDeleting(false)
        setConfirmingDelete(false)
        return
      }
      navigate('/sets')
    } catch (error) {
      setDeleteError(`삭제하지 못했습니다. ${getErrorMessage(error)}`)
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  if (loading) {
    return <p className="status">문제집을 불러오고 있습니다...</p>
  }

  if (!problemSet) {
    return (
      <section>
        {errorMessage !== '' ? (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        ) : (
          <p className="empty">문제집을 찾을 수 없습니다.</p>
        )}
        <Link to="/sets">문제집 목록으로</Link>
      </section>
    )
  }

  // 버튼을 보여 줄지만 정합니다. 다른 사용자의 수정과 삭제는 Facade와 Rules가 거절합니다.
  const mine = user ? isOwnedBy(problemSet, user.uid) : false

  return (
    <section>
      <h2>{problemSet.title}</h2>
      <dl className="problem-detail">
        <dt>공개</dt>
        <dd>
          <VisibilityBadge isPublic={problemSet.isPublic} />
        </dd>
        <dt>만든 사람</dt>
        <dd>{mine ? '나' : '다른 사용자'}</dd>
        <dt>문제 수</dt>
        <dd>{problemSet.items.length}개</dd>
        <dt>마지막 수정</dt>
        <dd>{problemSet.updatedAt.toLocaleDateString('ko-KR')}</dd>
      </dl>
      <div className="panel">
        <h3>담은 문제</h3>
        <ul className="set-items">
          {problemSet.items.map((item) => (
            <li key={setItemKey(item)}>
              <span className="problem-number">
                {PLATFORM_LABELS[item.platform]} {item.number}
              </span>
              {mine ? <Link to={`/problems/${setItemKey(item)}`}>{item.title}</Link> : <span>{item.title}</span>}
            </li>
          ))}
        </ul>
      </div>
      {!mine && <p className="hint">다른 사용자가 공개한 문제집입니다. 읽기만 할 수 있습니다.</p>}
      {deleteError !== '' && (
        <p className="error" role="alert">
          {deleteError}
        </p>
      )}
      {mine &&
        (confirmingDelete ? (
          <div className="confirm-box">
            <p>문제집을 지우면 되돌릴 수 없습니다. 담은 문제는 내 문제 목록에 그대로 남습니다. 삭제할까요?</p>
            <div className="form-actions">
              <button type="button" className="danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? '삭제하는 중...' : '삭제'}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
              >
                취소
              </button>
            </div>
          </div>
        ) : (
          <div className="form-actions">
            <Link to={`/sets/${problemSet.id}/edit`} className="button-link">
              수정
            </Link>
            <button type="button" className="danger" onClick={() => setConfirmingDelete(true)}>
              삭제
            </button>
          </div>
        ))}
    </section>
  )
}

export default ProblemSetDetailPage
