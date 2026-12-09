import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PLATFORM_LABELS, STATE_LABELS } from '../../domain/problem/problem.ts'
import { deleteProblem } from '../../data/firestore/problemStore.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import { useProblem } from '../hooks/useProblem.ts'

function ProblemDetailPage() {
  const user = useCurrentUser()
  const { problemKey } = useParams()
  const navigate = useNavigate()
  const { problem, loading, errorMessage } = useProblem(problemKey)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function handleDelete() {
    if (!user || !problem) {
      return
    }
    setDeleteError('')
    setDeleting(true)
    try {
      await deleteProblem(user.uid, problem.key)
      navigate('/problems')
    } catch (error) {
      setDeleteError(`삭제하지 못했습니다. ${getErrorMessage(error)}`)
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  if (loading) {
    return <p className="status">문제를 불러오고 있습니다...</p>
  }

  if (!problem) {
    return (
      <section>
        {errorMessage !== '' ? (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        ) : (
          <p className="empty">문제를 찾을 수 없습니다.</p>
        )}
        <Link to="/problems">문제 목록으로</Link>
      </section>
    )
  }

  return (
    <section>
      <p className="problem-number">
        {PLATFORM_LABELS[problem.platform]} {problem.number}
      </p>
      <h2>{problem.title}</h2>
      <dl className="problem-detail">
        <dt>상태</dt>
        <dd>
          <span className={`state state-${problem.state}`}>{STATE_LABELS[problem.state]}</span>
        </dd>
        <dt>태그</dt>
        <dd>{problem.tags.length > 0 ? problem.tags.map((tag) => `#${tag}`).join(' ') : '없음'}</dd>
        <dt>다음 복습</dt>
        <dd>{problem.nextReviewAt ? problem.nextReviewAt.toLocaleDateString('ko-KR') : '없음'}</dd>
        <dt>복습 기록</dt>
        <dd>{problem.reviews.length}회</dd>
        <dt>등록일</dt>
        <dd>{problem.createdAt.toLocaleDateString('ko-KR')}</dd>
        <dt>메모</dt>
        <dd className="memo">{problem.memo !== '' ? problem.memo : '없음'}</dd>
      </dl>
      {deleteError !== '' && (
        <p className="error" role="alert">
          {deleteError}
        </p>
      )}
      {confirmingDelete ? (
        <div className="confirm-box">
          <p>이 문제와 복습 기록을 모두 지웁니다. 삭제할까요?</p>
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
          <Link to={`/problems/${problem.key}/edit`} className="button-link">
            수정
          </Link>
          <button type="button" className="danger" onClick={() => setConfirmingDelete(true)}>
            삭제
          </button>
        </div>
      )}
    </section>
  )
}

export default ProblemDetailPage
