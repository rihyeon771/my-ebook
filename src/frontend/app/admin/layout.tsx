import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import AdminShell from '@/components/AdminShell';
import { requireAdmin } from '@/lib/server/auth';

export const metadata: Metadata = { title: '관리자', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin('/admin');
  return <div className="app"><AdminShell email={admin.email}>{children}</AdminShell></div>;
}
