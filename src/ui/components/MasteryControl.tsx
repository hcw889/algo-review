import { useState } from 'react'
import type { Problem } from '../../domain/problem/problem.ts'
import { canMarkMastered } from '../../domain/problem/problemRules.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

interface MasteryControlProps {
  problem: Problem
  onMastered: (problem: Problem) => void
}

function MasteryControl({ problem, onMastered }: MasteryControlProps) {
  const user = useCurrentUser()
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleConfirm() {
    if (!user) {
      return
    }
    setErrorMessage('')
    setSaving(true)
    try {
      const outcome = await createStudyFacade(user.uid).markMastered(problem)
      if (outcome.saved) {
        onMastered(outcome.problem)
        return
      }
      setErrorMessage(outcome.message)
    } catch (error) {
      setErrorMessage(`숙달로 바꾸지 못했습니다. ${getErrorMessage(error)}`)
    }
    setSaving(false)
    setConfirming(false)
  }

  if (problem.state !== 'reviewing') {
    return null
  }

  if (!canMarkMastered(problem)) {
    return <p className="hint">최근 두 기록이 모두 '혼자 해결'이면 숙달로 표시할 수 있습니다.</p>
  }

  return (
    <div className="mastery">
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      {confirming ? (
        <div className="confirm-box">
          <p>숙달로 바꾸면 더 복습하지 않고 메모 말고는 고칠 수 없습니다. 되돌릴 수 없습니다. 바꿀까요?</p>
          <div className="form-actions">
            <button type="button" onClick={handleConfirm} disabled={saving}>
              {saving ? '바꾸는 중...' : '숙달로 표시'}
            </button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)} disabled={saving}>
              취소
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)}>
          숙달로 표시
        </button>
      )}
    </div>
  )
}

export default MasteryControl
