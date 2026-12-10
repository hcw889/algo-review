import { doc, getDocFromServer, serverTimestamp, setDoc, updateDoc, type DocumentReference } from 'firebase/firestore'
import FirebaseClient from '../firebase/FirebaseClient.ts'
import type { ScheduleType } from '../../domain/review/schedule.ts'
import type { SettingsRepository } from '../../domain/ports.ts'

// FirestoreProblemRepository와 같은 이유로 서버에서만 읽습니다.
class FirestoreSettingsRepository implements SettingsRepository {
  private readonly userRef: DocumentReference

  constructor(uid: string) {
    this.userRef = doc(FirebaseClient.getInstance().db, 'users', uid)
  }

  // 설정 문서가 아직 없으면 고정 간격으로 봅니다.
  async getScheduleType(): Promise<ScheduleType> {
    const snapshot = await getDocFromServer(this.userRef)
    if (!snapshot.exists()) {
      return 'fixed'
    }
    return snapshot.data().scheduleType
  }

  // 처음 저장할 때 문서를 만들고, 그 뒤에는 복습 방식만 바꿉니다.
  async saveScheduleType(scheduleType: ScheduleType): Promise<void> {
    const snapshot = await getDocFromServer(this.userRef)
    if (snapshot.exists()) {
      await updateDoc(this.userRef, { scheduleType, updatedAt: serverTimestamp() })
      return
    }
    await setDoc(this.userRef, { scheduleType, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  }
}

export default FirestoreSettingsRepository
