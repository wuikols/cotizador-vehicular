'use client';

import { useState } from 'react';
import { monthLabel } from '@/lib/calc/months';
import type { YearMonth } from '@/lib/calc/types';

export default function MonthSelect({ options, value, onChange }: { options: YearMonth[]; value: YearMonth; onChange: (m: YearMonth) => void }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);

  const show = () => {
    setHover(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };
  const pick = (month: YearMonth) => {
    onChange(month);
    setOpen(false);
  };

  return (
    <div className="edit">
      <span className="label" id="month-label">Mes de factura y pago</span>
      <button
        type="button"
        className="month-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="month-label month-value"
        onClick={() => (open ? setOpen(false) : show())}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) return show();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setHover((i) => Math.max(0, Math.min(options.length - 1, i + step)));
          } else if (open && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            pick(options[hover]);
          } else if (e.key === 'Escape') setOpen(false);
        }}
      >
        <span id="month-value">{value ? monthLabel(value) : '—'}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="month-list" role="listbox" aria-labelledby="month-label">
          {options.map((month, i) => (
            <li
              key={month}
              role="option"
              aria-selected={month === value}
              className={i === hover ? 'hover' : ''}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(month);
              }}
            >
              {monthLabel(month)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
