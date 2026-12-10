import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PROBLEM_STATES, STATE_LABELS } from '../../domain/problem/problem.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import type { StudyStats } from '../../services/StudyFacade.ts'

function StatsPage() {
  const user = useCurrentUser()
  // 화면을 연 시각을 기준으로 연속 학습일을 세고, 다시 그려도 바뀌지 않게 둡니다.
  const [now] = useState(() => new Date())
  const [stats, setStats] = useState<StudyStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    createStudyFacade(user.uid)
      .getStats(now)
      .then((result) => {
        if (!ignore) {
          setStats(result)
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
  }, [user, now])

  return (
    <section>
      <h2>통계</h2>
      {loading && <p className="status">통계를 계산하고 있습니다...</p>}
      {errorMessage !== '' && (
        <p className="error" role="alert">
          통계를 불러오지 못했습니다. {errorMessage}
        </p>
      )}
      {stats !== null && stats.total === 0 && (
        <p className="empty">
          아직 등록한 문제가 없습니다. <Link to="/problems/new">문제 등록</Link>에서 푼 문제를 추가할 수 있습니다.
        </p>
      )}
      {stats !== null && stats.total > 0 && (
        <>
          <div className="stat-cards">
            <div className="panel stat-card">
              <p className="stat-label">연속 학습</p>
              <p className="stat-value">{stats.streak}일</p>
            </div>
            <div className="panel stat-card">
              <p className="stat-label">전체 문제</p>
              <p className="stat-value">{stats.total}개</p>
            </div>
          </div>
          <p className="hint">연속 학습은 복습을 기록한 날이 며칠 이어졌는지 셉니다. 오늘 기록이 없으면 어제까지 셉니다.</p>
          <div className="panel">
            <h3>상태별</h3>
            <dl className="stat-list">
              {PROBLEM_STATES.map((state) => (
                <div key={state}>
                  <dt>
                    <span className={`state state-${state}`}>{STATE_LABELS[state]}</span>
                  </dt>
                  <dd>{stats.states[state]}개</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="panel">
            <h3>태그별</h3>
            {stats.tags.length === 0 ? (
              <p className="empty">태그를 단 문제가 없습니다.</p>
            ) : (
              <ul className="tag-stats">
                {stats.tags.map((item) => (
                  <li key={item.tag}>
                    #{item.tag} {item.count}개
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default StatsPage
