interface VisibilityBadgeProps {
  isPublic: boolean
}

function VisibilityBadge({ isPublic }: VisibilityBadgeProps) {
  return <span className={isPublic ? 'visibility public' : 'visibility'}>{isPublic ? '공개' : '비공개'}</span>
}

export default VisibilityBadge
