import { useEffect, useState } from 'react'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

interface UndoBarProps {
  onUndone: () => void
}

function UndoBar({ onUndone }: UndoBarProps) {
  const user = useCurrentUser()
  const [lastLabel, setLastLabel] = useState(() => (user ? createStudyFacade(user.uid).lastActionLabel() : ''))
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [undoing, setUndoing] = useState(false)

  // 다른 화면에서 기록, 수정, 삭제를 해도 마지막 작업 이름이 바로 바뀌도록 이력의 변화를 받습니다.
  useEffect(() => {
    if (!user) {
      return
    }
    const facade = createStudyFacade(user.uid)
    facade.setHistoryListener(() => {
      setLastLabel(facade.lastActionLabel())
      setMessage('')
      setErrorMessage('')
    })
    return () => facade.setHistoryListener(null)
  }, [user])

  async function handleUndo() {
    if (!user) {
      return
    }
    setMessage('')
    setErrorMessage('')
    setUndoing(true)
    try {
      const outcome = await createStudyFacade(user.uid).undoLast()
      if (outcome.undone) {
        setMessage(`되돌렸습니다. (${outcome.label})`)
        onUndone()
      } else {
        setErrorMessage(outcome.message)
      }
    } catch (error) {
      setErrorMessage(`되돌리지 못했습니다. ${getErrorMessage(error)}`)
    }
    setUndoing(false)
  }

  if (lastLabel === '' && message === '' && errorMessage === '') {
    return null
  }

  return (
    <div className="undo-bar">
      {message !== '' && <p className="success">{message}</p>}
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      {lastLabel !== '' && (
        <div className="undo-row">
          <span>마지막 작업: {lastLabel}</span>
          <button type="button" className="small" onClick={handleUndo} disabled={undoing}>
            {undoing ? '되돌리는 중...' : '실행 취소'}
          </button>
        </div>
      )}
    </div>
  )
}

export default UndoBar
