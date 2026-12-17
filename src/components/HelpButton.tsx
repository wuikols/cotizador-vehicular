'use client';

import { useRef, useState, type FormEvent } from 'react';

type State = 'idle' | 'sending' | 'sent' | 'busy' | 'error';

const ERRORS = {
  busy: 'Se enviaron muchos mensajes seguidos. Inténtalo en unos minutos.',
  error: 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.',
};

export default function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>('idle');

  const open = () => {
    if (state === 'sent') setState('idle');
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setState('sending');
    try {
      const response = await fetch('/api/ayuda', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (response.ok) {
        form.reset();
        setState('sent');
      } else setState(response.status === 429 ? 'busy' : 'error');
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <button type="button" className="help-fab" aria-haspopup="dialog" onClick={open}>
        <span aria-hidden="true">?</span> Ayuda
      </button>
      <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title">
        <div className="help-head">
          <h2 id="help-title">¿Necesitas ayuda?</h2>
          <button type="button" className="help-close" aria-label="Cerrar" onClick={close}>✕</button>
        </div>
        {state === 'sent' ? (
          <div className="help-done" role="status">
            <p><b>Mensaje enviado.</b> Te responderemos al contacto que dejaste.</p>
            <button type="button" className="btn primary" onClick={close}>Listo</button>
          </div>
        ) : (
          <form onSubmit={send}>
            <label><span className="label">Nombre</span><input className="search" name="nombre" maxLength={80} required /></label>
            <label><span className="label">WhatsApp o correo</span><input className="search" name="contacto" maxLength={120} required /></label>
            <label><span className="label">Mensaje</span><textarea className="search" name="mensaje" rows={4} maxLength={2000} required /></label>
            <input className="help-trap" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <small>Estos datos los ve solo el administrador, para poder responderte.</small>
            {(state === 'busy' || state === 'error') && <p className="help-error" role="alert">{ERRORS[state]}</p>}
            <button className="btn primary" disabled={state === 'sending'}>{state === 'sending' ? 'Enviando…' : 'Enviar'}</button>
          </form>
        )}
      </dialog>
    </>
  );
}
