import { Link } from 'react-router'

function HomePage() {
  return (
    <section>
      <h2>오늘의 복습</h2>
      <p>
        오늘 복습할 문제 목록은 다음 단계에서 만듭니다. 등록한 문제는 <Link to="/problems">문제 목록</Link>에서 볼 수
        있습니다.
      </p>
    </section>
  )
}

export default HomePage
