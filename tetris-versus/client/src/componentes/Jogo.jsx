import Tabuleiro from './Tabuleiro.jsx';
import Placar from './Placar.jsx';
import LogEventos from './LogEventos.jsx';
import Proxima from './Proxima.jsx';

const TECLAS = {
  ArrowLeft: 'esquerda',
  ArrowRight: 'direita',
  ArrowUp: 'girar',
  ArrowDown: 'descer',
  ' ': 'queda',
};

export default function Jogo({ estado, enviar }) {
  const { codigo, status, membros, partida, meuId } = estado;
  const souAnfitriao = membros[0]?.id === meuId;
  const jogando = status === 'jogando';

  // Eventos de teclado via React (onKeyDown), sem tocar no DOM diretamente.
  const aoTeclar = (e) => {
    const acao = TECLAS[e.key];
    if (!acao) return;
    e.preventDefault();
    if (jogando) enviar({ tipo: 'acao', acao });
  };

  const botao = (acao, rotulo) => (
    <button className="botao botao-controle" disabled={!jogando} onClick={() => enviar({ tipo: 'acao', acao })}>
      {rotulo}
    </button>
  );

  // Sala de espera / entre partidas
  if (!partida) {
    return (
      <main className="jogo">
        <section className="espera">
          <p className="rotulo">Código da sala</p>
          <p className="codigo-sala">{codigo}</p>
          <p>Passe esse código para o seu adversário.</p>
          <ul className="log">
            {membros.map((m) => (
              <li key={m.id}>{m.nome} entrou{m.id === meuId ? ' (você)' : ''}</li>
            ))}
          </ul>
          {membros.length < 2 && <p className="aviso">Aguardando o segundo jogador…</p>}
          {membros.length === 2 && souAnfitriao && (
            <button className="botao botao-principal" onClick={() => enviar({ tipo: 'iniciar' })}>
              Iniciar partida
            </button>
          )}
          {membros.length === 2 && !souAnfitriao && <p className="aviso">Aguardando {membros[0].nome} iniciar…</p>}
        </section>
      </main>
    );
  }

  const eu = partida.jogadores.find((j) => j.id === meuId);
  const rival = partida.jogadores.find((j) => j.id !== meuId);
  const venci = partida.vencedorId === meuId;

  return (
    <main className="jogo" tabIndex={0} autoFocus onKeyDown={aoTeclar}>
      <header className="jogo-topo">
        <span className="chip">Sala {codigo}</span>
        <span className={`chip ${jogando ? 'chip-ativo' : ''}`}>{jogando ? 'Em jogo' : 'Fim de jogo'}</span>
      </header>

      <div className="jogo-palco">
        <Tabuleiro jogador={eu} destaque />

        <aside className="lateral">
          <Placar jogadores={partida.jogadores} meuId={meuId} vencedorId={partida.vencedorId} />
          <Proxima forma={eu.proxima} tipo={eu.proximaTipo} />
          <h3>Acontecendo agora</h3>
          <LogEventos eventos={partida.eventos} />
        </aside>

        <Tabuleiro jogador={rival} />
      </div>

      <div className="controles">
        {botao('esquerda', '◀')}
        {botao('girar', 'Girar')}
        {botao('direita', '▶')}
        {botao('descer', 'Descer')}
        {botao('queda', 'Queda')}
      </div>
      <p className="dica">Teclado: ← → movem, ↑ gira, ↓ desce, espaço joga a peça direto.</p>

      {!jogando && (
        <div className="fim">
          <div className={`fim-caixa ${venci ? 'fim-venci' : 'fim-perdi'}`}>
            <h2>{venci ? 'Você venceu!' : 'Você perdeu'}</h2>
            <p>{partida.motivoFim}</p>
            <button className="botao botao-principal" onClick={() => enviar({ tipo: 'revanche' })}>
              Voltar para a sala
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
