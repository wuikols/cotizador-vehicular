'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { formatMoneyInput } from '@/lib/calc/format';

interface Props {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  locked?: boolean;
  hideLabel?: boolean;
  name?: string;
}

/** Campo de pesos que se formatea mientras se escribe, sin mover el cursor. */
export default function MoneyInput({ label, value, onChange, locked, hideLabel, name }: Props) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (caret.current === null || !ref.current) return;
    let position = 0;
    for (let digits = 0; digits < caret.current && position < value.length; position++) {
      if (/\d/.test(value[position])) digits++;
    }
    ref.current.setSelectionRange(position, position);
    caret.current = null;
  }, [value]);

  return (
    <>
      {!hideLabel && <label className="label" htmlFor={id}>{label}</label>}
      <div className="money">
        <i aria-hidden="true">$</i>
        <input
          ref={ref}
          id={id}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          aria-label={hideLabel ? label : undefined}
          value={value}
          readOnly={locked}
          tabIndex={locked ? -1 : undefined}
          onChange={(e) => {
            caret.current = e.target.value.slice(0, e.target.selectionStart ?? 0).replace(/\D/g, '').length;
            onChange?.(formatMoneyInput(e.target.value));
          }}
        />
      </div>
    </>
  );
}
