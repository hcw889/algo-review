import { loadEnv } from 'vite'

const REQUIRED_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

// vite build와 같은 방식으로 .env 파일과 환경 변수를 읽습니다.
const env = loadEnv('production', process.cwd(), 'VITE_')

const invalidKeys = REQUIRED_KEYS.filter((key) => {
  const value = (env[key] ?? '').trim()
  return value === '' || value.startsWith('YOUR_')
})

if (invalidKeys.length > 0) {
  console.error('Firebase 설정값이 비어 있거나 YOUR_로 시작하는 예시값 그대로입니다.')
  for (const key of invalidKeys) {
    console.error(`- ${key}`)
  }
  console.error('.env.example을 .env.local로 복사하고 Firebase 콘솔의 값을 넣어 주세요.')
  process.exit(1)
}

console.log('Firebase 설정값 4개를 확인했습니다.')
