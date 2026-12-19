'use client'

import React, { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { OtpInput } from '@/components/ui/OtpInput'
import { Button } from '@/components/ui/Button'
import { useScaStore } from '@/store/scaStore'

/** "25000" -> "25 000" (the amount itself is shown exactly as sent). */
function groupThousands(amount?: string): string {
  if (!amount) return ''
  const [intPart, frac] = amount.split('.')
  if (!/^\d+$/.test(intPart)) return amount
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return frac ? `${grouped},${frac}` : grouped
}

function secondsLeft(expiresAt: string | undefined, now: number): number {
  if (!expiresAt) return 0
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
}

/**
 * Payment confirmation (strong authentication with dynamic linking, BCEAO
 * art. 85). Mounted once at the root; driven by useScaStore.
 */
export default function ScaDialog() {
  const { t } = useTranslation()
  const { open, submitting, challenge, error, pin, otp, setPin, setOtp, submit, cancel } = useScaStore()
  const [now, setNow] = useState(() => Date.now())

  // Countdown tick (state is only set from the timer callback).
  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [open])

  if (!challenge) return null
  const left = secondsLeft(challenge.expiresAt, now)

  const canSubmit = /^\d{6}$/.test(pin) && /^\d{6}$/.test(otp) && left > 0 && !submitting
  const errorText =
    error === 'SCA_INVALID_PIN'
      ? t('sca.error.pin', { defaultValue: 'Code PIN incorrect.' })
      : error === 'SCA_INVALID_CODE'
        ? t('sca.error.code', { defaultValue: 'Code SMS incorrect.' })
        : error === 'SCA_EXPIRED'
          ? t('sca.error.expired', { defaultValue: 'Le code a expiré : un nouveau code vient de vous être envoyé.' })
          : null

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (canSubmit) submit({ pin, otp })
  }

  return (
    <Dialog
      isOpen={open}
      onClose={() => !submitting && cancel()}
      title={t('sca.title', { defaultValue: 'Confirmez l’opération' })}
      description={t('sca.subtitle', {
        defaultValue: 'Pour votre sécurité, chaque paiement est confirmé avec votre code PIN et un code reçu par SMS.',
      })}
      className="max-w-md h-auto"
    >
      <form onSubmit={onSubmit} className="space-y-5 overflow-y-auto">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <ShieldCheck className="h-4 w-4 text-primary-400" />
            {challenge.label}
          </div>
          {challenge.amount && (
            <div className="font-satoshi text-2xl font-black text-white" data-testid="sca-amount">
              {groupThousands(challenge.amount)} {challenge.currency}
            </div>
          )}
          {challenge.beneficiary && (
            <div className="text-sm text-slate-300">
              {t('sca.to', { defaultValue: 'Vers' })}{' '}
              <span className="font-semibold text-white break-all" data-testid="sca-beneficiary">
                {challenge.beneficiary}
              </span>
            </div>
          )}
        </div>

        <Input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          label={t('sca.pin', { defaultValue: 'Code PIN' })}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          error={error === 'SCA_INVALID_PIN'}
          disabled={submitting}
        />

        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-400 block tracking-wide">
            {t('sca.code', {
              defaultValue: 'Code reçu par SMS au {{phone}}',
              phone: challenge.maskedPhone,
            })}
          </label>
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} error={error === 'SCA_INVALID_CODE'} />
          <p className="text-xs text-slate-500">
            {left > 0
              ? t('sca.expiresIn', {
                  defaultValue: 'Valable encore {{m}} min {{s}} s. Vérifiez que le montant et le bénéficiaire du SMS sont les bons.',
                  m: Math.floor(left / 60),
                  s: String(left % 60).padStart(2, '0'),
                })
              : t('sca.expired', { defaultValue: 'Code expiré. Annulez puis recommencez l’opération.' })}
          </p>
        </div>

        {errorText && (
          <p role="alert" className="text-sm font-semibold text-rose-400">
            {errorText}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" className="flex-1" onClick={cancel} disabled={submitting}>
            {t('sca.cancel', { defaultValue: 'Annuler' })}
          </Button>
          <Button type="submit" className="flex-1" disabled={!canSubmit}>
            {submitting
              ? t('sca.confirming', { defaultValue: 'Confirmation…' })
              : t('sca.confirm', { defaultValue: 'Confirmer' })}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
