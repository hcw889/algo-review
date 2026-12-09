import { useEffect, useState, type SubmitEvent } from 'react'
import {
  SCHEDULE_TYPE_DESCRIPTIONS,
  SCHEDULE_TYPE_LABELS,
  SCHEDULE_TYPES,
  type ScheduleType,
} from '../../domain/review/schedule.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

function SettingsPage() {
  const user = useCurrentUser()
  const [scheduleType, setScheduleType] = useState<ScheduleType>('fixed')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    repositoryFactory
      .createSettingsRepository(user.uid)
      .getScheduleType()
      .then((result) => {
        if (!ignore) {
          setScheduleType(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(`설정을 불러오지 못했습니다. ${getErrorMessage(error)}`)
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

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }
    setMessage('')
    setErrorMessage('')
    setSaving(true)
    try {
      await repositoryFactory.createSettingsRepository(user.uid).saveScheduleType(scheduleType)
      setMessage('저장했습니다. 다음 기록부터 이 방식으로 다음 복습일을 계산합니다.')
    } catch (error) {
      setErrorMessage(`저장하지 못했습니다. ${getErrorMessage(error)}`)
    }
    setSaving(false)
  }

  if (loading) {
    return <p className="status">설정을 불러오고 있습니다...</p>
  }

  return (
    <section>
      <h2>설정</h2>
      <form className="form-card" onSubmit={handleSubmit}>
        <fieldset className="option-list">
          <legend>복습 방식</legend>
          {SCHEDULE_TYPES.map((item) => (
            <label key={item} className="option">
              <input
                type="radio"
                name="scheduleType"
                value={item}
                checked={scheduleType === item}
                onChange={() => setScheduleType(item)}
              />
              <span>
                <strong>{SCHEDULE_TYPE_LABELS[item]}</strong>
                <br />
                {SCHEDULE_TYPE_DESCRIPTIONS[item]}
              </span>
            </label>
          ))}
        </fieldset>
        {message !== '' && (
          <p className="success" role="status">
            {message}
          </p>
        )}
        {errorMessage !== '' && (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? '저장하는 중...' : '저장'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default SettingsPage
