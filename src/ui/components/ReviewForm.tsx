import { useState, type SubmitEvent } from 'react'
import { RESULT_LABELS, REVIEW_RESULTS, type Problem, type ReviewResult } from '../../domain/problem/problem.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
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
    setErrorMessage('')
    setSubmitting(true)
    try {
      const outcome = await createStudyFacade(user.uid).recordReview(problem, result, minutesText)
      if (outcome.saved) {
        onSaved(outcome.problem)
        setResult('')
        setMinutesText('')
      } else {
        setErrorMessage(outcome.message)
      }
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
