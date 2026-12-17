'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { formatCLP, formatMoneyInput, parseCLP } from '@/lib/calc/format';
import { addMonths, currentMonth } from '@/lib/calc/months';
import { buildQuote } from '@/lib/calc/quote';
import { netPrice, soapFor } from '@/lib/calc/taxes';
import { isElectrified, isPluginHybrid } from '@/lib/catalog/plugin';
import type { Vehicle, YearMonth } from '@/lib/calc/types';
import type { Settings } from '@/lib/data/settings';
import ActivityBeacon from './ActivityBeacon';
import Header from './Header';
import HelpButton from './HelpButton';
import MoneyInput from './MoneyInput';
import MonthSelect from './MonthSelect';
import PrintDoc from './PrintDoc';
import Summary, { type Expenses } from './Summary';
import VehicleData from './VehicleData';
import VehicleSearch from './VehicleSearch';

const noSubscription = () => () => {};

export default function Calculator({ settings }: { settings: Settings }) {
  const { params } = settings;
  const initialExpenses = (): Expenses => ({
    inscripcion: formatMoneyInput(String(params.inscripcion)),
    soap: '',
    tag: formatMoneyInput(String(params.tag)),
    gastosAdm: formatMoneyInput(String(params.gastosAdm)),
  });

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [price, setPrice] = useState('');
  const [chosenMonth, setChosenMonth] = useState<YearMonth | null>(null);
  const [activoFijo, setActivoFijo] = useState(false);
  const [exentoEspecial, setExentoEspecial] = useState(false);
  const [expenses, setExpenses] = useState<Expenses>(initialExpenses);
  const [enchufable, setEnchufable] = useState(false);

  // El mes actual depende del reloj del navegador: se conoce recién en el cliente.
  const today = useSyncExternalStore(noSubscription, () => currentMonth(new Date()), () => '');
  const mes = chosenMonth ?? today;
  const options = today ? [addMonths(today, -1), today, addMonths(today, 1)] : [];

  useEffect(() => {
    let active = true;
    fetch(`/api/catalog?v=${settings.catalogVersion}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('catalog');
        const data: Vehicle[] = await r.json();
        if (active) {
          setVehicles(data);
          setStatus('ready');
        }
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [settings.catalogVersion]);

  const precio = parseCLP(price);
  const quote = buildQuote({
    vehicle,
    precio,
    mes: mes || '0000-01',
    utm: settings.utm,
    enchufable,
    activoFijo,
    exentoEspecial,
    gastos: {
      inscripcion: parseCLP(expenses.inscripcion),
      soap: expenses.soap === '' ? null : parseCLP(expenses.soap),
      tag: parseCLP(expenses.tag),
      gastosAdm: parseCLP(expenses.gastosAdm),
    },
  });

  const select = (v: Vehicle) => {
    setVehicle(v);
    setActivoFijo(false);
    setExentoEspecial(false);
    setEnchufable(isPluginHybrid(v));
    setExpenses((e) => ({ ...e, soap: formatMoneyInput(String(soapFor(v.tipoLey, params))) }));
  };

  const clear = () => {
    setVehicle(null);
    setPrice('');
    setChosenMonth(null);
    setActivoFijo(false);
    setExentoEspecial(false);
    setEnchufable(false);
    setExpenses(initialExpenses());
  };

  const neto = netPrice(precio);

  return (
    <>
      <div className="main">
        <Header indicadores={settings.indicadores} utm={settings.utm[mes]} />
        <main className="view">
          <div className="calc">
            <section className="card left">
              <h2>Vehículo y oferta</h2>
              <VehicleSearch vehicles={vehicles} selected={vehicle} onSelect={select} status={status} />
              <div className="edit-row">
                <MonthSelect options={options} value={mes} onChange={setChosenMonth} />
                <div className="edit">
                  <MoneyInput label="Precio ofrecido" value={price} onChange={setPrice} />
                </div>
              </div>
              <p className="net">{precio ? `Sin IVA ${formatCLP(neto)}  |  IVA ${formatCLP(precio - neto)}` : ''}</p>
              <VehicleData vehicle={vehicle} />
              {vehicle && isElectrified(vehicle) && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={vehicle.tipoLey === 'Electrico' || enchufable}
                    disabled={vehicle.tipoLey === 'Electrico'}
                    onChange={(e) => setEnchufable(e.target.checked)}
                  />
                  {vehicle.tipoLey === 'Electrico'
                    ? 'Eléctrico: permiso de circulación rebajado'
                    : 'Se enchufa (híbrido enchufable o REEV): permiso rebajado'}
                </label>
              )}
              {vehicle?.tipoLey === 'Camioneta' && (
                <label className="check">
                  <input type="checkbox" checked={activoFijo} onChange={(e) => setActivoFijo(e.target.checked)} />
                  Activo fijo de empresa con IVA
                </label>
              )}
              <label className="check">
                <input type="checkbox" checked={exentoEspecial} onChange={(e) => setExentoEspecial(e.target.checked)} />
                Taxi o vehículo especial (exento de impuesto verde)
              </label>
            </section>
            <Summary
              quote={quote}
              precio={precio}
              expenses={expenses}
              soapNote={vehicle ? `Según tipo: ${vehicle.tipoLey.toLowerCase()}` : 'Según tipo de vehículo'}
              onExpense={(key, value) => setExpenses((e) => ({ ...e, [key]: value }))}
              onClear={clear}
              ready={Boolean(mes)}
            />
          </div>
          <p className="notice">
            Registramos la actividad de esta calculadora (vehículo, precio y ciudad aproximada) durante el día. Para ubicarte,
            tu dirección IP se consulta en un servicio externo y no se guarda.
          </p>
        </main>
      </div>
      <ActivityBeacon cit={vehicle?.cit ?? ''} precio={precio} />
      <HelpButton />
      {mes && <PrintDoc vehicle={vehicle} precio={precio} mes={mes} quote={quote} expenses={expenses} />}
    </>
  );
}
