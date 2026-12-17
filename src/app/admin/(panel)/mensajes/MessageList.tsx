'use client';

import { useCallback, useEffect, useState } from 'react';
import { MESSAGES_CHANGED } from '@/components/PendingBadge';
import { contactLink } from '@/lib/help';
import { getMessages, setResolved, type StoredMessage } from './actions';

const when = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'medium', timeStyle: 'short' });

export default function MessageList() {
  const [messages, setMessages] = useState<StoredMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      getMessages()
        .then((result) => {
          setMessages(result);
          setError(result ? null : 'Tu sesión terminó. Vuelve a ingresar.');
        })
        .catch(() => setError('No se pudo actualizar. Se reintenta solo.')),
    [],
  );

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const toggle = async (message: StoredMessage) => {
    const saved = await setResolved(message.id, !message.resuelto).catch(() => false);
    if (!saved) return setError('No se pudo guardar. Inténtalo de nuevo.');
    await load();
    window.dispatchEvent(new Event(MESSAGES_CHANGED));
  };

  return (
    <>
      {error && <p className="missing flush" role="alert">{error}</p>}
      {messages?.length === 0 && <p className="hint">Todavía no hay mensajes.</p>}
      {messages?.map((message) => {
        const link = contactLink(message.contacto);
        return (
          <article className={`card message${message.resuelto ? ' done' : ''}`} key={message.id}>
            <header>
              <b>{message.nombre}</b>
              <time dateTime={message.creado_en}>{when(message.creado_en)}</time>
            </header>
            <p>{message.mensaje}</p>
            <footer>
              <span>{message.contacto}</span>
              {link && (
                <a className="btn" href={link} target="_blank" rel="noopener noreferrer">
                  {link.startsWith('mailto:') ? 'Responder por correo' : 'Responder por WhatsApp'}
                </a>
              )}
              <button type="button" className="btn" onClick={() => toggle(message)}>
                {message.resuelto ? 'Reabrir' : 'Marcar resuelto'}
              </button>
            </footer>
          </article>
        );
      })}
    </>
  );
}
