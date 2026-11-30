// Tabela dinâmica do placar: nomes e pontuação atualizados a cada mensagem do servidor.
export default function Placar({ jogadores, meuId, vencedorId }) {
  const ordenados = [...jogadores].sort((a, b) => b.pontos - a.pontos);
  return (
    <table className="tabela placar">
      <thead>
        <tr>
          <th>Jogador</th>
          <th>Pontos</th>
          <th>Linhas</th>
          <th>Nível</th>
        </tr>
      </thead>
      <tbody>
        {ordenados.map((j) => (
          <tr
            key={j.id}
            className={[
              j.id === meuId ? 'linha-eu' : '',
              j.id === vencedorId ? 'linha-vencedor' : '',
              !j.vivo ? 'linha-fora' : '',
            ].join(' ')}
          >
            <td>{j.nome}{j.id === meuId ? ' (você)' : ''}</td>
            <td>{j.pontos}</td>
            <td>{j.linhas}</td>
            <td>{j.nivel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
