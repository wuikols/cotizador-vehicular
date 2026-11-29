'use client';

import { useState, useTransition, type DragEvent } from 'react';
import type { RowError } from '@/lib/catalog/parse';
import { applyImport, previewImport, type Preview } from './actions';

const number = new Intl.NumberFormat('es-CL');

function RowTable({ rows }: { rows: RowError[] }) {
  return (
    <div className="scroll">
      <table>
        <thead><tr><th>Fila</th><th>CIT</th><th>Detalle</th></tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.cit}><td>{e.fila}</td><td>{e.cit}</td><td>{e.motivo}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const choose = (next: File | null) => {
    setFile(next);
    setPreview(null);
    setDone(null);
    setError(null);
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!pending) choose(e.dataTransfer.files[0] ?? null);
  };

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
      <label
        className={`drop${over ? ' over' : ''}${file ? ' has' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <input
          type="file"
          accept=".csv,.xlsx"
          aria-label="Archivo del SII"
          onChange={(e) => choose(e.target.files?.[0] ?? null)}
        />
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {file ? <path d="M20 6 9 17l-5-5" /> : <path d="M12 16V4m0 0-5 5m5-5 5 5M4 20h16" />}
        </svg>
        <strong>{file ? file.name : 'Arrastra el archivo aquí o haz clic para elegirlo'}</strong>
        <span>
          {file
            ? `${number.format(Math.ceil(file.size / 1024))} KB. Haz clic para cambiarlo.`
            : 'CSV o Excel (.xlsx) de hasta 4 MB'}
        </span>
      </label>
      <div className="upload-actions">
        <button type="button" className="btn primary" disabled={!file || pending || Boolean(ready)} onClick={review}>
          {pending && !ready ? 'Revisando…' : 'Revisar archivo'}
        </button>
      </div>
      {error && <p className="missing flush" role="alert">{error}</p>}
      {done && <p className="saved" role="status">{done}</p>}
      {ready && (
        <div className="preview">
          <p><b>{number.format(ready.total)} vehículos en el archivo</b></p>
          <p>
            {number.format(ready.resumen.nuevos)} nuevos, {number.format(ready.resumen.modificados)} modificados,{' '}
            {number.format(ready.resumen.eliminados)} eliminados.
          </p>
          {ready.corrections.length > 0 && (
            <>
              <h3>Filas corregidas automáticamente</h3>
              <RowTable rows={ready.corrections} />
            </>
          )}
          {ready.errors.length > 0 && (
            <>
              <h3>Filas con error (se cargan, pero la calculadora mostrará &quot;Sin datos&quot;)</h3>
              <RowTable rows={ready.errors} />
            </>
          )}
          {ready.resumen.sospechoso && (
            <label className="check">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              Entiendo que se eliminarán vehículos
            </label>
          )}
          <div className="upload-actions">
            <button
              type="button"
              className="btn primary"
              disabled={pending || (ready.resumen.sospechoso && !confirmed)}
              onClick={apply}
            >
              {pending ? 'Aplicando…' : 'Aplicar cambios'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
