'use client';

import { useState, useTransition } from 'react';
import { applyImport, previewImport, type Preview } from './actions';

const number = new Intl.NumberFormat('es-CL');

export default function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const data = () => {
    const form = new FormData();
    if (file) form.set('file', file);
    return form;
  };

  const review = () =>
    startTransition(async () => {
      setDone(null);
      setError(null);
      setConfirmed(false);
      const result = await previewImport(data());
      if ('error' in result) {
        setPreview(null);
        setError(result.error);
      } else setPreview(result);
    });

  const apply = () =>
    startTransition(async () => {
      const result = await applyImport(data(), confirmed);
      if ('error' in result) setError(result.error);
      else {
        setPreview(null);
        setError(null);
        setDone(`Catálogo actualizado: ${number.format(result.total)} vehículos`);
      }
    });

  const ready = preview && !('error' in preview) ? preview : null;

  return (
    <>
      <label className="label" htmlFor="file">Archivo del SII</label>
      <input
        id="file"
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setPreview(null);
          setDone(null);
          setError(null);
        }}
      />
      <p className="hint spaced">CSV o Excel (.xlsx) de hasta 4 MB. Antes de aplicar verás qué cambia.</p>
      <button type="button" className="btn" disabled={!file || pending} onClick={review}>Revisar archivo</button>
      {error && <p className="missing flush" role="alert">{error}</p>}
      {done && <p className="saved" role="status">{done}</p>}
      {ready && (
        <div className="preview">
          <p><b>{number.format(ready.total)} vehículos en el archivo</b></p>
          <p>
            {number.format(ready.resumen.nuevos)} nuevos, {number.format(ready.resumen.modificados)} modificados,{' '}
            {number.format(ready.resumen.eliminados)} eliminados.
          </p>
          {ready.errors.length > 0 && (
            <>
              <p>Filas con error (se cargan, pero la calculadora mostrará &quot;Sin datos&quot;):</p>
              <div className="scroll">
                <table>
                  <thead><tr><th>Fila</th><th>CIT</th><th>Motivo</th></tr></thead>
                  <tbody>
                    {ready.errors.map((e) => (
                      <tr key={e.cit}><td>{e.fila}</td><td>{e.cit}</td><td>{e.motivo}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {ready.resumen.sospechoso && (
            <label className="check">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              Entiendo que se eliminarán vehículos
            </label>
          )}
          <button
            type="button"
            className="btn primary"
            disabled={pending || (ready.resumen.sospechoso && !confirmed)}
            onClick={apply}
          >
            Aplicar cambios
          </button>
        </div>
      )}
    </>
  );
}
