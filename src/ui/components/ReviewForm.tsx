import { useState, type SubmitEvent } from 'react'
import { RESULT_LABELS, REVIEW_RESULTS, type Problem, type ReviewResult } from '../../domain/problem/problem.ts'
import { applyReview } from '../../domain/problem/problemRules.ts'
import { parseMinutes } from '../../domain/review/reviewInput.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

interface ReviewFormProps {
  problem: Problem
  onSaved: (problem: Problem) => void
}

function ReviewForm({ problem, onSaved }: ReviewFormProps) {
  const user = useCurrentUser()
  const [result, setResult] = useState<ReviewResult | ''>('')
  const [minutesText, setMinutesText] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }
    if (result === '') {
      setErrorMessage('풀이 결과를 골라 주세요.')
      return
    }
    const minutes = parseMinutes(minutesText)
    if (minutes === null) {
      setErrorMessage('걸린 시간은 0부터 600 사이의 정수(분)로 입력해 주세요.')
      return
    }

    setErrorMessage('')
    setSubmitting(true)
    try {
      // 설정을 바꾼 직후에도 맞게 계산하도록 기록할 때마다 복습 방식을 읽습니다.
      const scheduleType = await repositoryFactory.createSettingsRepository(user.uid).getScheduleType()
      const changes = applyReview(problem, { result, minutes, reviewedAt: new Date() }, scheduleType)
      await repositoryFactory.createProblemRepository(user.uid).saveReview(problem.key, changes)
      onSaved({ ...problem, ...changes })
      setResult('')
      setMinutesText('')
    } catch (error) {
      setErrorMessage(`기록하지 못했습니다. ${getErrorMessage(error)}`)
    }
    setSubmitting(false)
  }

  return (
    <form className="review-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="option-list horizontal">
        <legend>결과</legend>
        {REVIEW_RESULTS.map((item) => (
          <label key={item} className="option">
            <input
              type="radio"
              name="result"
              value={item}
              checked={result === item}
              onChange={() => setResult(item)}
            />
            {RESULT_LABELS[item]}
          </label>
        ))}
      </fieldset>
      <label>
        걸린 시간(분, 선택)
        <input
          inputMode="numeric"
          value={minutesText}
          onChange={(event) => setMinutesText(event.target.value)}
          placeholder="예: 30"
        />
      </label>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? '기록하는 중...' : '기록'}
        </button>
      </div>
    </form>
  )
}

export default ReviewForm
