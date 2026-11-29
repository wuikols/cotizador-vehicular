'use client';

/** Suele ocurrir cuando la pestaña es anterior a la última publicación: recargar lo resuelve. */
export default function ErrorPage() {
  return (
    <main className="login">
      <div className="card">
        <h2>No se pudo completar</h2>
        <p>Es posible que haya una versión nueva de la página. Recárgala y vuelve a intentarlo.</p>
        <button type="button" className="btn primary" onClick={() => window.location.reload()}>Recargar</button>
        {/* Carga completa a propósito: así se descarta la versión antigua de la página. */}
        {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
        <button type="button" className="btn" onClick={() => window.location.assign('/')}>Ir a la calculadora</button>
      </div>
    </main>
  );
}
