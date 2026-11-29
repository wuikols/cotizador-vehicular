import type { ReactNode } from 'react';
import Sidebar from '@/components/Sidebar';
import { requireAdmin } from '@/lib/supabase/server';
import { logout } from '../actions';

export const dynamic = 'force-dynamic';

const ITEMS = [
  { href: '/admin/en-vivo', label: 'En vivo' },
  { href: '/admin/cargar', label: 'Cargar vehículos' },
  { href: '/admin/enchufables', label: 'Enchufables' },
  { href: '/admin/parametros', label: 'Parámetros' },
];

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="app">
      <Sidebar
        items={ITEMS}
        footer={
          <form action={logout}>
            <button className="access" style={{ width: '100%' }}>Salir</button>
          </form>
        }
      />
      <div className="main">{children}</div>
    </div>
  );
}
