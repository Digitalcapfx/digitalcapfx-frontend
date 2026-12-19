'use client'

import { create } from 'zustand'

/**
 * Strong customer authentication (BCEAO art. 85).
 *
 * When the API answers 428 SCA_REQUIRED, the axios interceptor calls `ask()`
 * with the challenge (amount, beneficiary, masked phone). The ScaDialog shows it
 * and resolves the promise with the PIN and SMS code, or rejects it when the
 * user cancels. The interceptor then replays the exact same request.
 */
export interface ScaChallenge {
  challengeId: string
  expiresAt: string
  operation: string
  label: string
  amount?: string
  currency?: string
  beneficiary: string
  channel: string
  maskedPhone: string
}

export interface ScaCredentials {
  pin: string
  otp: string
}

/** Error code shown under the inputs when a confirmation attempt failed. */
export type ScaErrorCode = 'SCA_INVALID_PIN' | 'SCA_INVALID_CODE' | 'SCA_EXPIRED' | null

export class ScaCancelledError extends Error {
  // Shaped like an API error so pages' existing `apiErrorMessage(err)` handling works.
  response = { status: 499, data: { success: false, error: { code: 'SCA_CANCELLED', message: 'operation cancelled' } } }
  constructor() {
    super('SCA cancelled')
    this.name = 'ScaCancelledError'
  }
}

interface ScaState {
  open: boolean
  submitting: boolean
  challenge: ScaChallenge | null
  error: ScaErrorCode
  pin: string
  otp: string
  setPin: (v: string) => void
  setOtp: (v: string) => void
  resolve: ((c: ScaCredentials) => void) | null
  reject: ((e: Error) => void) | null
  ask: (challenge: ScaChallenge, error?: ScaErrorCode) => Promise<ScaCredentials>
  submit: (c: ScaCredentials) => void
  cancel: () => void
  close: () => void
}

export const useScaStore = create<ScaState>((set, get) => ({
  open: false,
  submitting: false,
  challenge: null,
  error: null,
  pin: '',
  otp: '',
  setPin: (pin) => set({ pin }),
  setOtp: (otp) => set({ otp }),
  resolve: null,
  reject: null,

  ask: (challenge, error = null) =>
    new Promise<ScaCredentials>((resolve, reject) => {
      // A previous, unanswered prompt is cancelled rather than left hanging.
      get().reject?.(new ScaCancelledError())
      // Clear only what was wrong: a mistyped SMS code keeps the PIN, and vice versa.
      const keepPin = get().open && error !== 'SCA_INVALID_PIN'
      const keepOtp = get().open && error === 'SCA_INVALID_PIN'
      set({
        open: true, submitting: false, challenge, error, resolve, reject,
        pin: keepPin ? get().pin : '',
        otp: keepOtp ? get().otp : '',
      })
    }),

  submit: (c) => {
    const { resolve } = get()
    set({ submitting: true, resolve: null, reject: null })
    resolve?.(c)
  },

  cancel: () => {
    const { reject } = get()
    set({ open: false, submitting: false, resolve: null, reject: null, pin: '', otp: '' })
    reject?.(new ScaCancelledError())
  },

  close: () => set({ open: false, submitting: false, resolve: null, reject: null, error: null, pin: '', otp: '' }),
}))
