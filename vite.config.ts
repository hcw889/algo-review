import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // 하위 경로에 배포할 때만 VITE_BASE_PATH로 바꿉니다.
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
})
