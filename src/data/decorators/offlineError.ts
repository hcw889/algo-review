import { FirebaseError } from 'firebase/app'

// Firestore가 서버에 닿지 못할 때 쓰는 오류 코드와 같게 만들어, 화면이 같은 안내 문장을 보여 주게 합니다.
export function offlineError(): FirebaseError {
  return new FirebaseError('unavailable', '인터넷에 연결되어 있지 않아 요청을 보내지 않았습니다.')
}
