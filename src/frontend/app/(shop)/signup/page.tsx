import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import { safeNext } from '@/lib/api';
import { getMember } from '@/lib/server/auth';
import { isUuid } from '@/lib/server/http';

export const metadata: Metadata = { title: '회원가입' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; cart?: string }> }) {
  const { next, cart } = await searchParams;
  const target = safeNext(next);
  if (await getMember()) redirect(target);
  return <AuthForm mode="signup" next={target} cart={isUuid(cart) ? cart : undefined}/>;
}
