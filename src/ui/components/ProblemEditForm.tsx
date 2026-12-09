import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { PLATFORM_LABELS, type Problem } from '../../domain/problem/problem.ts'
import { canEditDetails } from '../../domain/problem/problemRules.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

interface ProblemEditFormProps {
  problem: Problem
}

function ProblemEditForm({ problem }: ProblemEditFormProps) {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [title, setTitle] = useState(problem.title)
  const [tagsText, setTagsText] = useState(problem.tags.join(', '))
  const [memo, setMemo] = useState(problem.memo)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const locked = !canEditDetails(problem)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }
    setErrorMessage('')
    setSubmitting(true)
    try {
      const message = await createStudyFacade(user.uid).editProblem(problem, { title, tagsText, memo })
      if (message !== '') {
        setErrorMessage(message)
        setSubmitting(false)
        return
      }
      navigate(`/problems/${problem.key}`)
    } catch (error) {
      setErrorMessage(`저장하지 못했습니다. ${getErrorMessage(error)}`)
      setSubmitting(false)
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <p className="problem-number">
        {PLATFORM_LABELS[problem.platform]} {problem.number} (플랫폼과 번호는 바꿀 수 없습니다)
      </p>
      {locked && <p className="hint">숙달된 문제는 메모만 고칠 수 있습니다.</p>}
      <label>
        제목
        <input value={title} onChange={(event) => setTitle(event.target.value)} disabled={locked} />
      </label>
      <label>
        태그 (쉼표로 구분)
        <input
          value={tagsText}
          onChange={(event) => setTagsText(event.target.value)}
          placeholder="예: dp, 그래프"
          disabled={locked}
        />
      </label>
      <label>
        메모
        <textarea value={memo} onChange={(event) => setMemo(event.target.value)} rows={4} />
      </label>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? '저장하는 중...' : '저장'}
        </button>
        <Link to={`/problems/${problem.key}`}>취소</Link>
      </div>
    </form>
  )
}

export default ProblemEditForm
