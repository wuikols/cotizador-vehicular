'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import ThemeToggle from './ThemeToggle';

export interface NavItem {
  href: string;
  label: string;
}

/** `items` son las páginas de administración; `footer` reemplaza el acceso cuando hay sesión. */
export default function Sidebar({ items = [], footer }: { items?: NavItem[]; footer?: ReactNode }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      <div className="logo"><i>C</i> Cotizador vehicular</div>
      {[{ href: '/', label: 'Calculadora' }, ...items].map((item) => (
        <Link key={item.href} href={item.href} aria-current={path === item.href ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
      <ThemeToggle />
      {footer ?? <Link className="access" href="/admin/login">Acceso administrador</Link>}
    </nav>
  );
}
