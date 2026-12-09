import { describe, expect, it, vi } from 'vitest'
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import FirebaseClient from '../../src/data/firebase/FirebaseClient.ts'

// 실제 Firebase에 연결하지 않도록 초기화 함수를 가짜로 바꿉니다.
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({ name: 'test-app' })) }))
vi.mock('firebase/auth', () => ({ getAuth: vi.fn(() => ({ name: 'test-auth' })) }))
vi.mock('firebase/firestore', () => ({ getFirestore: vi.fn(() => ({ name: 'test-db' })) }))

describe('FirebaseClient', () => {
  it('import만 해서는 초기화하지 않고, getInstance()를 처음 부를 때 한 번만 초기화한다', () => {
    expect(initializeApp).not.toHaveBeenCalled()

    const first = FirebaseClient.getInstance()
    const second = FirebaseClient.getInstance()

    expect(second).toBe(first)
    expect(initializeApp).toHaveBeenCalledTimes(1)
    expect(getAuth).toHaveBeenCalledTimes(1)
    expect(getFirestore).toHaveBeenCalledTimes(1)
    expect(first.auth).toEqual({ name: 'test-auth' })
    expect(first.db).toEqual({ name: 'test-db' })
  })
})
