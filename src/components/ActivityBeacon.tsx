'use client';

import { useEffect } from 'react';

const EVERY = 20_000;

function sessionId(): string {
  try {
    let id = sessionStorage.getItem('sesion');
    if (!id) sessionStorage.setItem('sesion', (id = crypto.randomUUID()));
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Avisa al servidor qué se está consultando. Un fallo aquí nunca afecta a la calculadora. */
export default function ActivityBeacon({ cit, precio }: { cit: string; precio: number }) {
  useEffect(() => {
    const sesion = sessionId();
    const send = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/activity', {
        method: 'POST',
        body: JSON.stringify({ sesion, cit, precio: precio > 0 && precio <= 1e9 ? precio : null }),
        keepalive: true,
      }).catch(() => {});
    };
    // Espera a que el vendedor termine de escribir.
    const first = setTimeout(send, 6000);
    const repeat = setInterval(send, EVERY);
    return () => {
      clearTimeout(first);
      clearInterval(repeat);
    };
  }, [cit, precio]);
  return null;
}
