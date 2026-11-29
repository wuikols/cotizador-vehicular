import type { ReactNode } from 'react';
import AdminNav from '@/components/AdminNav';
import { requireAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="app">
      <AdminNav />
      <div className="main">{children}</div>
    </div>
  );
}
