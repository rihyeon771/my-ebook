'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { api, ApiFailure, messageOf } from '@/lib/api';
import Icon from './Icon';

const AGREEMENTS = [
  ['ageConfirmed', '만 14세 이상 보호자예요'], ['termsAgreed', '이용약관에 동의해요'], ['privacyAgreed', '개인정보 수집·이용에 동의해요'],
] as const;
const PROVIDER: Record<string, string> = { kakao: '카카오로 가입된 이메일이에요', google: '구글로 가입된 이메일이에요' };

// next: 로그인 뒤 돌아갈 주소, cart: 로그인 뒤 이어서 담을 책 ID
export default function AuthForm({ mode, next, cart }: { mode: 'login' | 'signup'; next: string; cart?: string }) {
  const signup = mode === 'signup';
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const other = `${signup ? '/login' : '/signup'}?${new URLSearchParams({ next, ...(cart ? { cart } : {}) })}`;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '');
    setBusy(true);
    setErrors({});
    try {
      await api('POST', `/auth/${mode}`, {
        email: text('email'), password: text('password'),
        ...(signup ? { passwordConfirm: text('passwordConfirm'), ...Object.fromEntries(AGREEMENTS.map(([key]) => [key, form.has(key)])) } : {}),
      });
      // 이미 담았거나 산 책이면 실패하지만 로그인은 끝났으므로 그대로 이동한다
      if (cart) await api('POST', '/cart/items', { bookId: cart }).catch(() => {});
      window.location.assign(next);
    } catch (err) {
      const provider = err instanceof ApiFailure && err.code === 'EMAIL_TAKEN' ? PROVIDER[err.details?.provider] : undefined;
      const fields = err instanceof ApiFailure ? err.fields : {};
      setErrors(Object.keys(fields).length ? fields : { form: provider ?? messageOf(err) });
      setBusy(false);
    }
  };

  const field = (name: string, label: string, type: string, autoComplete: string) => <label className="block text-[13px] font-bold">{label}
    <input className="mt-2 block h-12 w-full rounded-md border border-[#dedbd4] px-4 text-[15px] font-normal" name={name} type={type} autoComplete={autoComplete} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined}/>
    {errors[name] && <span id={`${name}-error`} className="mt-2 block text-xs font-normal text-[#b3261e]">{errors[name]}</span>}
  </label>;

  return <main className="wrap inner-page"><div className="mx-auto max-w-[420px]">
    <div className="kicker">WELCOME</div><h1 className="mt-2 mb-2 text-[28px] font-[750] tracking-[-.04em]">{signup ? '회원가입' : '로그인'}</h1>
    <p className="mb-7 text-sm text-[#746e63]">{cart ? '마치면 장바구니에 담아 둘게요.' : signup ? '보호자 계정으로 가입해 주세요. 아이 정보는 받지 않아요.' : '읽던 이야기를 이어서 만나요.'}</p>
    <form className="grid gap-5" onSubmit={submit} noValidate>
      {field('email', '이메일', 'email', 'email')}
      {field('password', '비밀번호', 'password', signup ? 'new-password' : 'current-password')}
      {signup && <>
        <p className="-mt-2 text-xs text-[#8a8275]">영문과 숫자를 넣어 8자 이상</p>
        {field('passwordConfirm', '비밀번호 확인', 'password', 'new-password')}
        <fieldset className="grid gap-3 text-sm">{AGREEMENTS.map(([key, label]) => <label key={key} className="flex items-start gap-2"><input className="mt-1" type="checkbox" name={key}/><span>{label} <b className="text-[#b2562c]">(필수)</b>{errors[key] && <span className="block text-xs text-[#b3261e]">{errors[key]}</span>}</span></label>)}</fieldset>
      </>}
      {errors.form && <p role="alert" className="text-sm text-[#b3261e]">{errors.form}</p>}
      <button className="primary-button full" disabled={busy}>{busy ? '잠시만 기다려 주세요' : signup ? '가입하기' : '로그인'} <Icon name="arrow" size={18}/></button>
    </form>
    <p className="mt-6 text-center text-sm text-[#746e63]">{signup ? '이미 계정이 있어요?' : '처음이에요?'} <Link className="font-bold text-[#2f4a7a]" href={other}>{signup ? '로그인' : '회원가입'}</Link></p>
  </div></main>;
}
