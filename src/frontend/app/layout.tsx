import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/Toast';
import './globals.css';

export const metadata: Metadata = {
  title: { default: '옛이야기 책방', template: '%s | 옛이야기 책방' },
  description: '옛말도 술술, 끝까지 읽는 우리 옛이야기 전자책',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko" data-scroll-behavior="smooth"><body><ToastProvider>{children}</ToastProvider></body></html>;
}
