'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

export interface NavItem {
  href: string;
  label: string;
  badge?: ReactNode;
}

/** `items` son las páginas de administración; `footer` reemplaza el acceso cuando hay sesión. */
export default function Sidebar({ items = [], footer }: { items?: NavItem[]; footer?: ReactNode }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      <div className="logo"><Logo /> Cotizauto</div>
      {[{ href: '/', label: 'Calculadora' } as NavItem, ...items].map((item) => (
        <Link key={item.href} href={item.href} aria-current={path === item.href ? 'page' : undefined}>
          {item.label}
          {item.badge}
        </Link>
      ))}
      <ThemeToggle />
      {footer ?? <Link className="access" href="/admin/login">Acceso administrador</Link>}
    </nav>
  );
}
