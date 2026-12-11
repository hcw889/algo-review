import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { PLATFORM_LABELS, type Problem } from '../../domain/problem/problem.ts'
import { MAX_SET_ITEMS, mergeSetItems, setItemKey, type ProblemSet } from '../../domain/problemSet/problemSet.ts'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'

interface ProblemSetFormProps {
  // 새 문제집을 만들 때는 null입니다.
  problemSet: ProblemSet | null
}

function ProblemSetForm({ problemSet }: ProblemSetFormProps) {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [title, setTitle] = useState(problemSet ? problemSet.title : '')
  const [isPublic, setIsPublic] = useState(problemSet ? problemSet.isPublic : false)
  const [selectedKeys, setSelectedKeys] = useState<string[]>(problemSet ? problemSet.items.map(setItemKey) : [])
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const backPath = problemSet ? `/sets/${problemSet.id}` : '/sets'

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    createStudyFacade(user.uid)
      .getProblems()
      .then((result) => {
        if (!ignore) {
          setProblems(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setLoadError(`내 문제 목록을 불러오지 못했습니다. ${getErrorMessage(error)}`)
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

  const options = mergeSetItems(problemSet ? problemSet.items : [], problems)

  function toggle(key: string) {
    setSelectedKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }
    setErrorMessage('')
    setSubmitting(true)
    const values = { title, isPublic, items: options.filter((item) => selectedKeys.includes(setItemKey(item))) }
    const facade = createStudyFacade(user.uid)
    try {
      const message = problemSet
        ? await facade.editProblemSet(problemSet, values)
        : await facade.createProblemSet(values)
      if (message !== '') {
        setErrorMessage(message)
        setSubmitting(false)
        return
      }
      navigate(backPath)
    } catch (error) {
      setErrorMessage(`저장하지 못했습니다. ${getErrorMessage(error)}`)
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="status">내 문제 목록을 불러오고 있습니다...</p>
  }

  // 내 문제를 불러오지 못하면 고를 수 있는 문제가 빠지므로 폼을 보여 주지 않습니다.
  if (loadError !== '') {
    return (
      <>
        <p className="error" role="alert">
          {loadError}
        </p>
        <Link to={backPath}>돌아가기</Link>
      </>
    )
  }

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <label>
        문제집 이름
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="예: 그래프 기초" />
      </label>
      <label className="option">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        <span>공개 (로그인한 다른 사용자가 읽을 수 있고, 고칠 수는 없습니다)</span>
      </label>
      <fieldset>
        <legend>
          담을 문제 ({selectedKeys.length}개 고름, 최대 {MAX_SET_ITEMS}개)
        </legend>
        {options.length === 0 ? (
          <p className="hint">
            담을 문제가 없습니다. <Link to="/problems/new">문제 등록</Link>에서 먼저 문제를 추가해 주세요.
          </p>
        ) : (
          <div className="option-list set-options">
            {options.map((item) => {
              const key = setItemKey(item)
              return (
                <label key={key} className="option">
                  <input type="checkbox" checked={selectedKeys.includes(key)} onChange={() => toggle(key)} />
                  <span>
                    {PLATFORM_LABELS[item.platform]} {item.number} {item.title}
                  </span>
                </label>
              )
            })}
          </div>
        )}
      </fieldset>
      {errorMessage !== '' && (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? '저장하는 중...' : problemSet ? '저장' : '만들기'}
        </button>
        <Link to={backPath}>취소</Link>
      </div>
    </form>
  )
}

export default ProblemSetForm
