import Sidebar from './Sidebar';

const ITEMS = [
  { href: '/admin/en-vivo', label: 'En vivo' },
  { href: '/admin/cargar', label: 'Cargar vehículos' },
  { href: '/admin/parametros', label: 'Parámetros' },
];

/** Menú del administrador con sesión: el mismo en la calculadora y en el panel. */
export default function AdminNav() {
  return (
    <Sidebar
      items={ITEMS}
      footer={
        <form action="/admin/salir" method="post">
          <button className="access" style={{ width: '100%' }}>Salir</button>
        </form>
      }
    />
  );
}
