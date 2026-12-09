import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  NUMBER_EXAMPLES,
  PLATFORM_LABELS,
  PLATFORMS,
  makeProblemKey,
  type Platform,
  type ProblemInput,
} from '../../domain/problem/problem.ts'
import { normalizeNumber, parseTags, validateProblemInput } from '../../domain/problem/problemInput.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

function ProblemCreatePage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [platform, setPlatform] = useState<Platform>('boj')
  const [number, setNumber] = useState('')
  const [title, setTitle] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [memo, setMemo] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }

    const input: ProblemInput = {
      platform,
      number: normalizeNumber(platform, number),
      title: title.trim(),
      tags: parseTags(tagsText),
      memo: memo.trim(),
    }
    const message = validateProblemInput(input)
    if (message !== '') {
      setErrorMessage(message)
      return
    }

    setErrorMessage('')
    setSubmitting(true)
    try {
      const result = await repositoryFactory.createProblemRepository(user.uid).create(input)
      if (result === 'duplicate') {
        setErrorMessage(`이미 등록된 문제입니다. (${makeProblemKey(input.platform, input.number)})`)
        setSubmitting(false)
        return
      }
      navigate('/problems')
    } catch (error) {
      setErrorMessage(`저장하지 못했습니다. ${getErrorMessage(error)}`)
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h2>문제 등록</h2>
      <form className="form-card" onSubmit={handleSubmit} noValidate>
        <label>
          플랫폼
          <select value={platform} onChange={(event) => setPlatform(event.target.value as Platform)}>
            {PLATFORMS.map((item) => (
              <option key={item} value={item}>
                {PLATFORM_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
        <label>
          문제 번호
          <input
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            placeholder={`예: ${NUMBER_EXAMPLES[platform]}`}
          />
        </label>
        <label>
          제목
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          태그 (쉼표로 구분)
          <input value={tagsText} onChange={(event) => setTagsText(event.target.value)} placeholder="예: dp, 그래프" />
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
            {submitting ? '등록하는 중...' : '등록'}
          </button>
          <Link to="/problems">취소</Link>
        </div>
      </form>
    </section>
  )
}

export default ProblemCreatePage
