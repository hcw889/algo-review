import { useEffect, useState } from 'react'

// 브라우저가 알려 주는 연결 상태가 바뀔 때마다 안내 줄을 보이거나 숨깁니다.
function ConnectionBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    function handleOnline() {
      setOnline(true)
    }
    function handleOffline() {
      setOnline(false)
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (online) {
    return null
  }

  return (
    <p className="error" role="alert">
      인터넷 연결이 끊겼습니다. 연결되기 전에는 기록, 등록, 수정, 삭제, 설정을 저장하지 않습니다.
    </p>
  )
}

export default ConnectionBanner
