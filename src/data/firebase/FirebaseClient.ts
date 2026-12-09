import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

// Firebase 앱은 한 번만 초기화해야 하므로 객체를 하나만 만들어 모든 곳에서 함께 씁니다.
class FirebaseClient {
  private static instance: FirebaseClient | null = null

  readonly app: FirebaseApp
  readonly auth: Auth
  readonly db: Firestore

  // 밖에서 new로 만들 수 없도록 생성자를 막고 getInstance()로만 얻게 합니다.
  private constructor() {
    this.app = initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    })
    this.auth = getAuth(this.app)
    this.db = getFirestore(this.app)
  }

  static getInstance(): FirebaseClient {
    if (FirebaseClient.instance === null) {
      FirebaseClient.instance = new FirebaseClient()
    }
    return FirebaseClient.instance
  }
}

export default FirebaseClient
