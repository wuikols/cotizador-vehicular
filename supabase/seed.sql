-- Valores iniciales. Repetible: no pisa lo que ya haya cambiado el administrador.
insert into public.parametros (id, inscripcion, soap_auto, soap_camioneta, soap_furgon, tag, gastos_adm)
values (1, 89560, 8790, 13890, 15180, 15000, 50000)
on conflict (id) do nothing;

insert into public.utm (mes, valor, fuente) values
  ('2026-01', 69751, 'SII'), ('2026-02', 69611, 'SII'), ('2026-03', 69889, 'SII'), ('2026-04', 69889, 'SII'),
  ('2026-05', 70588, 'SII'), ('2026-06', 71506, 'SII'), ('2026-07', 71649, 'SII'), ('2026-08', 71649, 'SII'),
  ('2026-09', 71721, 'SII'), ('2026-10', 72151, 'SII'), ('2026-11', 72440, 'SII'), ('2026-12', 72802, 'SII')
on conflict (mes) do nothing;
