/** Logo "Ruta": una C hecha camino. Toma el color del texto; la línea central usa el fondo. */
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 256 256" aria-hidden="true">
      <path
        fill="currentColor"
        d="M208.61 208.61A114 114 0 1 1 208.61 47.39L163.36 92.64A50 50 0 1 0 163.36 163.36Z"
      />
      <path
        fill="none"
        stroke="var(--mark-line, #fff)"
        strokeWidth="14"
        d="M162.65 202.32A82 82 0 0 1 119.43 209.55M87.19 197.49A82 82 0 0 1 56.28 167.75M46.65 138.28A82 82 0 0 1 56.28 88.25M71.4 68.52A82 82 0 0 1 156 51"
      />
    </svg>
  );
}
