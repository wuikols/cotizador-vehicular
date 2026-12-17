'use client';

import { useEffect, useState } from 'react';
import { countPending } from '@/app/admin/(panel)/mensajes/actions';

export const MESSAGES_CHANGED = 'mensajes:cambio';

/** Cantidad de mensajes sin resolver. Se actualiza sola mientras el panel está abierto. */
export default function PendingBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () =>
      countPending()
        .then((n) => active && setCount(n ?? 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    window.addEventListener(MESSAGES_CHANGED, load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener(MESSAGES_CHANGED, load);
    };
  }, []);

  if (!count) return null;
  return <span className="badge" data-testid="mensajes-pendientes" title="Mensajes sin resolver">{count}</span>;
}
