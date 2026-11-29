'use client';

import { formatCLP } from '@/lib/calc/format';
import type { Quote } from '@/lib/calc/quote';
import MoneyInput from './MoneyInput';
import { greenTaxLine, permitLine, type Line } from './lines';

export interface Expenses {
  inscripcion: string;
  soap: string;
  tag: string;
  gastosAdm: string;
}

interface Props {
  quote: Quote;
  precio: number;
  expenses: Expenses;
  soapNote: string;
  onExpense: (key: keyof Expenses, value: string) => void;
  onClear: () => void;
  ready: boolean;
}

function TaxRow({ title, line, testId }: { title: string; line: Line; testId: string }) {
  return (
    <div className="row">
      <div>
        <p><span className="dot tax" aria-hidden="true" />{title}</p>
        <small>{line.note}</small>
      </div>
      <div className={`val${line.free ? ' free' : ''}`} data-testid={testId}>{line.value}</div>
    </div>
  );
}

export default function Summary({ quote, precio, expenses, soapNote, onExpense, onClear, ready }: Props) {
  const total = quote.total ?? 0;
  const taxes = (quote.iv?.status === 'ok' ? quote.iv.clp : 0) + (quote.permiso?.status === 'ok' ? quote.permiso.clp : 0);
  const share = (n: number) => `${total ? (n / total) * 100 : 0}%`;
  const rows: { key: keyof Expenses; label: string; note: string; locked?: boolean }[] = [
    { key: 'inscripcion', label: 'Inscripción y placas', note: 'Registro Civil. Valor fijo', locked: true },
    { key: 'soap', label: 'SOAP', note: soapNote },
    { key: 'tag', label: 'TAG', note: 'Contrato' },
    { key: 'gastosAdm', label: 'Gastos administrativos', note: 'Concesionario' },
  ];
  const missing = ready ? quote.faltan : [];

  return (
    <section className="card summary" aria-label="Total de la cotización">
      <div className="total">
        <span>Total a pagar por el cliente</span>
        <strong data-testid="total">{quote.total === null ? 'Incompleto' : formatCLP(total)}</strong>
        <div className="bar" aria-hidden="true">
          <i style={{ width: share(total ? precio : 0), background: 'var(--bar)' }} />
          <i style={{ width: share(taxes), background: 'var(--accent)' }} />
          <i style={{ width: share(total ? quote.gastosTotal - taxes : 0), background: 'var(--track)' }} />
        </div>
        <div className="legend">
          <span>Vehículo <b>{formatCLP(total ? precio : 0)}</b></span>
          <span>Gastos <b>{formatCLP(total ? quote.gastosTotal : 0)}</b></span>
        </div>
      </div>
      <p className="group">Impuestos</p>
      <TaxRow title="Impuesto verde" line={greenTaxLine(quote)} testId="iv" />
      <TaxRow title="Permiso de circulación" line={permitLine(quote)} testId="permiso" />
      <p className="group">Gastos de inscripción y entrega</p>
      {rows.map((row) => (
        <div className="row" key={row.key}>
          <div>
            <p><span className="dot" aria-hidden="true" />{row.label}</p>
            <small>{row.note}</small>
          </div>
          <MoneyInput label={row.label} hideLabel locked={row.locked} value={expenses[row.key]} onChange={(v) => onExpense(row.key, v)} />
        </div>
      ))}
      <div className="actions">
        <button type="button" className="btn primary" disabled={!ready || quote.faltan.length > 0} onClick={() => window.print()}>
          Imprimir o guardar PDF
        </button>
        <button type="button" className="btn" onClick={onClear}>Limpiar</button>
      </div>
      {missing.length > 0 && <p className="missing" role="status">Para imprimir falta: {missing.join(', ')}.</p>}
    </section>
  );
}
