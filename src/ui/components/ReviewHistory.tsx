import { RESULT_LABELS, type Review } from '../../domain/problem/problem.ts'

interface ReviewHistoryProps {
  reviews: Review[]
}

function ReviewHistory({ reviews }: ReviewHistoryProps) {
  if (reviews.length === 0) {
    return <p className="empty">아직 기록이 없습니다.</p>
  }

  // 최근 기록이 위에 오도록 순서를 뒤집어 보여 줍니다.
  const latestFirst = [...reviews].reverse()
  return (
    <ol className="review-history">
      {latestFirst.map((review) => (
        <li key={review.reviewedAt.getTime()}>
          <span>{review.reviewedAt.toLocaleString('ko-KR')}</span>
          <span>{RESULT_LABELS[review.result]}</span>
          <span>{review.minutes > 0 ? `${review.minutes}분` : '시간 기록 없음'}</span>
        </li>
      ))}
    </ol>
  )
}

export default ReviewHistory
