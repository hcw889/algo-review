import { useEffect, useState } from 'react'
import { createStudyFacade } from '../../app/studyFacade.ts'
import { useCurrentUser } from '../../app/authContext.ts'

const MAX_NOTICES = 3

function NoticeBar() {
  const user = useCurrentUser()
  const [notices, setNotices] = useState<string[]>([])

  // 기록이나 숙달 뒤에 구독자들이 보낸 알림을 받습니다. 화면을 떠나면 구독을 끊습니다.
  useEffect(() => {
    if (!user) {
      return
    }
    // 같은 문장은 한 번만 두고 맨 뒤로 옮기며, 최근 알림 몇 개만 보여 줍니다.
    return createStudyFacade(user.uid).watchNotices((message) => {
      setNotices((current) => [...current.filter((item) => item !== message), message].slice(-MAX_NOTICES))
    })
  }, [user])

  if (notices.length === 0) {
    return null
  }

  return (
    <div className="notice-bar" role="status">
      <ul>
        {notices.map((notice) => (
          <li key={notice}>{notice}</li>
        ))}
      </ul>
      <button type="button" className="small secondary" onClick={() => setNotices([])}>
        닫기
      </button>
    </div>
  )
}

export default NoticeBar
