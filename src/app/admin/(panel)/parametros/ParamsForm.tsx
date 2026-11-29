'use client';

import { useActionState, useState } from 'react';
import MoneyInput from '@/components/MoneyInput';
import { PARAM_FIELDS } from '@/lib/admin/params';
import { formatMoneyInput } from '@/lib/calc/format';
import type { Params } from '@/lib/calc/types';
import { saveParams } from './actions';

export default function ParamsForm({ params }: { params: Params }) {
  const [state, action, pending] = useActionState(saveParams, {});
  const [values, setValues] = useState(() =>
    Object.fromEntries(PARAM_FIELDS.map((f) => [f.key, formatMoneyInput(String(params[f.key]))])),
  );
  return (
    <form action={action}>
      <div className="param-grid">
        {PARAM_FIELDS.map((field) => (
          <div key={field.key}>
            <MoneyInput
              label={field.label}
              name={field.key}
              value={values[field.key]}
              onChange={(value) => setValues((v) => ({ ...v, [field.key]: value }))}
            />
          </div>
        ))}
      </div>
      <div className="form-foot">
        <button className="btn primary" disabled={pending}>Guardar cambios</button>
        {state.error && <p className="missing" role="alert">{state.error}</p>}
        {state.saved && !pending && <p className="saved" role="status">Cambios guardados</p>}
      </div>
    </form>
  );
}
