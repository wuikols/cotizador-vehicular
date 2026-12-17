'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Achica la imagen y la vuelve a codificar, lo que además le quita la ubicación y otros metadatos. */
async function shrink(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas'))), 'image/jpeg', 0.82),
  );
}

type State = 'idle' | 'sending' | 'sent' | 'busy' | 'error';

const ERRORS = {
  busy: 'Se enviaron muchos mensajes seguidos. Inténtalo en unos minutos.',
  error: 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.',
};

export default function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>('idle');
  const [image, setImage] = useState<{ blob: Blob; name: string; url: string } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    if (!image) return;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  const attach = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    if (!TYPES.includes(file.type)) return setImageError('Solo se pueden adjuntar imágenes JPG, PNG o WebP.');
    setPreparing(true);
    try {
      const blob = await shrink(file);
      if (blob.size > 2_097_152) setImageError('La imagen es demasiado pesada. Prueba con otra.');
      else setImage({ blob, name: file.name || 'imagen', url: URL.createObjectURL(blob) });
    } catch {
      setImageError('No se pudo leer la imagen. Prueba con otra.');
    } finally {
      setPreparing(false);
    }
  };

  const paste = (event: ClipboardEvent) => {
    const file = [...event.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();
    attach(file);
  };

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
      // Sin content-type a mano: el navegador pone el del formulario con su separador.
      const data = new FormData(form);
      if (image) data.set('imagen', image.blob, 'imagen.jpg');
      const response = await fetch('/api/ayuda', { method: 'POST', body: data });
      if (response.ok) {
        form.reset();
        setImage(null);
        setImageError(null);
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
          <form onSubmit={send} onPaste={paste}>
            <label><span className="label">Nombre</span><input className="search" name="nombre" maxLength={80} required /></label>
            <label><span className="label">WhatsApp o correo</span><input className="search" name="contacto" maxLength={120} required /></label>
            <label><span className="label">Mensaje</span><textarea className="search" name="mensaje" rows={4} maxLength={2000} required /></label>
            {image ? (
              <div className="help-image">
                {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
                <img src={image.url} alt="" />
                <span>{image.name}</span>
                <button type="button" className="help-close" aria-label="Quitar imagen" onClick={() => setImage(null)}>✕</button>
              </div>
            ) : (
              <label className="help-attach">
                <input
                  type="file"
                  accept={TYPES.join(',')}
                  onChange={(e) => {
                    attach(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <b>{preparing ? 'Preparando…' : 'Adjuntar imagen'}</b>
                <span>Opcional. También puedes pegarla con Ctrl+V.</span>
              </label>
            )}
            {imageError && <p className="help-error" role="alert">{imageError}</p>}
            <input className="help-trap" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <small>Estos datos los ve solo el administrador, para poder responderte.</small>
            {(state === 'busy' || state === 'error') && <p className="help-error" role="alert">{ERRORS[state]}</p>}
            <button className="btn primary" disabled={state === 'sending' || preparing}>{state === 'sending' ? 'Enviando…' : 'Enviar'}</button>
          </form>
        )}
      </dialog>
    </>
  );
}
