export default function PageTitle({ title }: { title: string }) {
  return (
    <header className="top">
      <div>
        <h1>{title}</h1>
        <p>Solo administrador</p>
      </div>
    </header>
  );
}
