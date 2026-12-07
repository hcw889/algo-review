import { FirebaseError } from 'firebase/app'

export function getErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return '알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
  }

  switch (error.code) {
    case 'auth/invalid-credential':
      return '이메일 또는 비밀번호가 올바르지 않습니다.'
    case 'auth/invalid-email':
      return '이메일 형식이 올바르지 않습니다.'
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일입니다.'
    case 'auth/weak-password':
      return '비밀번호는 6자 이상이어야 합니다.'
    case 'auth/too-many-requests':
      return '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.'
    case 'auth/network-request-failed':
      return '네트워크에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.'
    default:
      return `요청을 처리하지 못했습니다. (${error.code})`
  }
}
