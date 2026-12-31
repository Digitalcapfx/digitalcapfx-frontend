'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Loader2, Check, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { OtpInput } from '@/components/ui/OtpInput'
import PhoneInput from '@/components/ui/PhoneInput'
import { useRegisterStore } from '@/store/registerStore'
import { useMutation } from '@tanstack/react-query'
import { authService } from '@/services/auth.service'
import { toast } from 'sonner'
import { isValidPhoneNumber } from 'react-phone-number-input'
import { useLanguageStore } from '@/store/languageStore'
import { smsErrorMessage } from '@/lib/smsErrors'

import Link from 'next/link'
import { apiErrorMessage } from '@/lib/apiErrors'

export const PhoneVerifyStep: React.FC = () => {
  const { t, language } = useLanguageStore();
  const {
    phone,
    updateCredentials,
    setStep
  } = useRegisterStore();

  const [otpCode, setOtpCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [timer, setTimer] = useState(300); // 5 minutes
  const [resendCooldown, setResendCooldown] = useState(false);
  // SMS fallback: the same code can be sent to an e-mail address.
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [fallbackEmail, setFallbackEmail] = useState('');
  const [codeSentByEmail, setCodeSentByEmail] = useState(false);

  // Timer loop for resending code
  useEffect(() => {
    if (!codeSent || timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [codeSent, timer]);

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Send OTP Mutation
  const sendOtpMutation = useMutation({
    mutationFn: (phoneNum: string) => authService.sendPhoneOtp(phoneNum),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success(t('messages.sms.codeSent'));
        setCodeSent(true);
        setTimer(300);
        setResendCooldown(false);
      } else {
        const msg = apiErrorMessage(data, 'errors.action.sendSms');
        setErrorMsg(msg);
        toast.error(msg);
      }
    },
    onError: (err: any) => {
      console.error('Send OTP Error:', err);
      // SMS provider down (e.g. out of credits): the request was recorded, so the
      // same sign-up code can be sent by e-mail. Open that form straight away.
      if (err?.response?.data?.error?.code === 'SMS_UNAVAILABLE') {
        setCodeSent(true);
        setShowEmailForm(true);
        setTimer(300);
        setResendCooldown(false);
        const msg = t('auth.signup.smsDownUseEmail');
        setErrorMsg(msg);
        toast.info(msg);
        return;
      }
      // Explicit, translated message when SMS cannot reach this number/country.
      const smsMsg = smsErrorMessage(err, phone, t, language);
      if (smsMsg) {
        setErrorMsg(smsMsg);
        toast.error(smsMsg);
        return;
      }
      const msg = apiErrorMessage(err, 'errors.action.sendSms');
      setErrorMsg(msg);
      toast.error(msg);
    }
  });

  // 1b. SMS not received: send the code by e-mail
  const sendEmailOtpMutation = useMutation({
    mutationFn: (payload: { phone: string; email: string }) =>
      authService.sendPhoneOtpByEmail(payload.phone, payload.email),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success(t('auth.signup.codeSentByEmail'));
        setCodeSentByEmail(true);
        setShowEmailForm(false);
        setOtpCode('');
        setErrorMsg('');
        setTimer(600);
      } else {
        const msg = apiErrorMessage(data, 'errors.action.sendEmailCode');
        setErrorMsg(msg);
        toast.error(msg);
      }
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, 'errors.action.sendEmailCode');
      setErrorMsg(msg);
      toast.error(msg);
    }
  });

  // 2. Verify OTP Mutation
  const verifyOtpMutation = useMutation({
    mutationFn: (payload: { phone: string; code: string; email?: string }) =>
      authService.verifyPhoneOtp(payload.phone, payload.code, payload.email),
    onSuccess: (data, variables) => {
      if (data?.success) {
        // Keep the signed proof: POST /auth/register requires it (valid 60 min).
        const proof = data?.data?.verificationToken || data?.data?.verification_token || '';
        // Code received by e-mail: the account must use that e-mail address.
        const viaEmail = variables.email?.trim().toLowerCase() || '';
        updateCredentials(viaEmail
          ? { phoneVerificationToken: proof, codeEmail: viaEmail, email: viaEmail }
          : { phoneVerificationToken: proof, codeEmail: '' });
        toast.success(t('messages.sms.phoneVerified'));
        setStep('account-type');
      } else {
        const msg = apiErrorMessage(data, 'errors.invalidOtp');
        setErrorMsg(msg);
        toast.error(msg);
      }
    },
    onError: (err: any) => {
      console.error('Verify OTP Error:', err);
      const msg = apiErrorMessage(err, 'errors.invalidOtp');
      setErrorMsg(msg);
      toast.error(msg);
    }
  });

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setPhoneError('');

    if (!phone) {
      setPhoneError(t('messages.validation.phoneRequired'));
      return;
    }
    if (!isValidPhoneNumber(phone)) {
      setPhoneError(t('messages.validation.phoneInvalid'));
      return;
    }

    sendOtpMutation.mutate(phone);
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (phone && otpCode.length === 6) {
      verifyOtpMutation.mutate(
        codeSentByEmail ? { phone, code: otpCode, email: fallbackEmail } : { phone, code: otpCode }
      );
    }
  };

  const handleResend = () => {
    if (resendCooldown) return;
    setResendCooldown(true);
    setCodeSentByEmail(false);
    sendOtpMutation.mutate(phone);
  };

  const handleSendByEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const mail = fallbackEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setErrorMsg(t('messages.validation.email'));
      return;
    }
    setErrorMsg('');
    sendEmailOtpMutation.mutate({ phone, email: mail });
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div>
        {!codeSent ? (
          <>
            <span className="text-[10px] font-bold text-cyan-400 tracking-[0.2em] uppercase font-mono block mb-1 select-none">
              Step 1 of 5
            </span>
            <h1 className="font-satoshi font-black text-3xl text-white tracking-tight">
              Get Started with DigitalCap FX
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-1 select-none">
              <span className="text-slate-350 text-sm font-sans">Already have an account?</span>
              <Link 
                href="/login" 
                className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-500/50 font-bold text-xs transition-all duration-200 shadow-sm shadow-cyan-500/10"
              >
                <span>Sign in</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => {
                setCodeSent(false);
                setOtpCode('');
                setCodeSentByEmail(false);
                setShowEmailForm(false);
              }}
              className="inline-flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-slate-350 transition-colors font-sans select-none mb-3 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Change phone number</span>
            </button>
            <h1 className="font-satoshi font-black text-2xl text-white tracking-tight">
              Verify your phone
            </h1>
            <p className="text-slate-400 text-sm font-sans mt-1 leading-relaxed">
              {codeSentByEmail ? t('auth.signup.codeSentToEmail') : 'We sent a 6-digit security code to'} <br />
              <strong className="text-white font-mono font-bold">{codeSentByEmail ? fallbackEmail : phone}</strong>
            </p>
          </>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-2xl text-xs font-semibold text-rose-400 font-sans select-none">
          {errorMsg}
        </div>
      )}

      {!codeSent ? (
        <form onSubmit={handleSendCode} className="space-y-6">
          <PhoneInput
            required
            label="Phone number*"
            placeholder="Enter phone number"
            value={phone}
            onChange={(val) => {
              updateCredentials({ phone: val || '' });
              if (phoneError) setPhoneError('');
            }}
            error={phoneError}
          />

          <Button
            type="submit"
            variant="primary"
            disabled={!phone || sendOtpMutation.isPending}
            className="w-full rounded-xl h-[52px] font-bold text-base bg-gradient-to-r from-primary-600 via-primary-500 to-cyan-500 hover:from-primary-500 hover:to-cyan-400 text-white shadow-xl shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
            rightIcon={sendOtpMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
          >
            {sendOtpMutation.isPending ? 'Sending code...' : 'Continue'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} className="space-y-6">
          <div className="max-w-[340px] flex justify-center py-2">
            <OtpInput
              value={otpCode}
              onChange={setOtpCode}
              length={6}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={otpCode.length !== 6 || verifyOtpMutation.isPending}
            className="w-full rounded-xl h-[52px] font-bold text-base bg-gradient-to-r from-primary-600 via-primary-500 to-cyan-500 hover:from-primary-500 hover:to-cyan-400 text-white shadow-xl shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
          >
            {verifyOtpMutation.isPending ? 'Verifying...' : 'Verify & Continue'}
          </Button>

          <div className="flex justify-between items-center text-xs font-semibold select-none pt-2 font-sans text-slate-500">
            <div>
              Code expires in <span className="text-white font-mono">{formatTime(timer)}</span>
            </div>
            {timer > 0 ? (
              <span className="text-slate-650">Resend code</span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendCooldown || sendOtpMutation.isPending}
                className="text-primary-400 hover:underline cursor-pointer"
              >
                {resendCooldown ? 'Wait...' : 'Resend code'}
              </button>
            )}
          </div>

          {/* SMS fallback: receive the same code by e-mail */}
          {!codeSentByEmail && !showEmailForm && (
            <button
              type="button"
              onClick={() => { setShowEmailForm(true); setErrorMsg(''); }}
              className="w-full inline-flex items-center justify-center space-x-2 text-xs font-bold text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer select-none pt-1"
            >
              <Mail className="h-4 w-4" />
              <span>{t('auth.signup.noSmsGetEmail')}</span>
            </button>
          )}
        </form>
      )}

      {codeSent && showEmailForm && (
        <form onSubmit={handleSendByEmail} className="space-y-3 p-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5">
          <p className="text-xs text-slate-300 font-sans leading-relaxed">{t('auth.signup.emailFallbackHelp')}</p>
          <input
            type="email"
            required
            autoComplete="email"
            value={fallbackEmail}
            onChange={(e) => setFallbackEmail(e.target.value)}
            placeholder="email@example.com"
            className="w-full h-[48px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-sm text-white font-sans focus:outline-none focus:border-primary-500/80 focus:ring-2 focus:ring-primary-500/20 placeholder-slate-500"
          />
          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowEmailForm(false)}
              className="rounded-xl h-11 text-xs font-bold px-4"
            >
              {t('auth.signup.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!fallbackEmail || sendEmailOtpMutation.isPending}
              className="flex-1 rounded-xl h-11 text-xs font-bold"
              rightIcon={sendEmailOtpMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            >
              {t('auth.signup.sendCodeByEmail')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
