import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import FirebaseClient from '../firebase/FirebaseClient.ts'
import type { ScheduleType } from '../../domain/review/schedule.ts'

function userDoc(uid: string) {
  return doc(FirebaseClient.getInstance().db, 'users', uid)
}

// 설정 문서가 아직 없으면 고정 간격으로 봅니다.
export async function fetchScheduleType(uid: string): Promise<ScheduleType> {
  const snapshot = await getDoc(userDoc(uid))
  if (!snapshot.exists()) {
    return 'fixed'
  }
  return snapshot.data().scheduleType
}

// 처음 저장할 때 문서를 만들고, 그 뒤에는 복습 방식만 바꿉니다.
export async function saveScheduleType(uid: string, scheduleType: ScheduleType): Promise<void> {
  const ref = userDoc(uid)
  const snapshot = await getDoc(ref)
  if (snapshot.exists()) {
    await updateDoc(ref, { scheduleType, updatedAt: serverTimestamp() })
    return
  }
  await setDoc(ref, { scheduleType, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
}
