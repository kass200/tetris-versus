// Lista dinâmica: itens entram embaixo e os mais antigos saem (o servidor mantém só 8).
export default function LogEventos({ eventos }) {
  return (
    <ul className="log">
      {eventos.map((e) => (
        <li key={e.id}>{e.texto}</li>
      ))}
    </ul>
  );
}
