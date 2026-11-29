'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login } from '../actions';

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <main className="login">
      <form action={action} className="card">
        <h2>Acceso administrador</h2>
        <label className="label" htmlFor="email">Usuario</label>
        <input className="search" id="email" name="email" autoComplete="username" autoCapitalize="none" required />
        <label className="label" htmlFor="password">Clave</label>
        <input className="search" id="password" name="password" type="password" autoComplete="current-password" required />
        {state.error && <p className="missing" role="alert">{state.error}</p>}
        <button className="btn primary" disabled={pending}>Ingresar</button>
        <Link className="btn" href="/">Volver a la calculadora</Link>
      </form>
    </main>
  );
}
