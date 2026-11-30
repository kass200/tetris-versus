// Tabela dinâmica: uma linha por partida salva no banco (Neon).
export default function Ranking({ partidas }) {
  if (partidas.length === 0) {
    return <p className="vazio">Nenhuma partida registrada ainda. Jogue a primeira!</p>;
  }
  return (
    <table className="tabela">
      <thead>
        <tr>
          <th>Vencedor</th>
          <th>Pontos</th>
          <th>Perdedor</th>
          <th>Pontos</th>
        </tr>
      </thead>
      <tbody>
        {partidas.map((p) => (
          <tr key={p.id}>
            <td>{p.vencedor}</td>
            <td>{p.pontos_vencedor}</td>
            <td>{p.perdedor}</td>
            <td>{p.pontos_perdedor}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
