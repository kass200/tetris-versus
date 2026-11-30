import { useMemo } from 'react';

// Desenha um tabuleiro só com JSX: cada célula é uma div com a classe do tipo da peça.
export default function Tabuleiro({ jogador, destaque }) {
  const flash = useMemo(() => new Set(jogador.flash), [jogador.flash]);

  const classes = [
    'tabuleiro',
    destaque ? 'tabuleiro-meu' : 'tabuleiro-rival',
    jogador.perigo && jogador.vivo ? 'tabuleiro-perigo' : '',
    !jogador.vivo ? 'tabuleiro-fora' : '',
    jogador.lixoPendente > 0 ? 'tabuleiro-lixo' : '',
  ].join(' ');

  return (
    <div className="tabuleiro-bloco">
      <div className="tabuleiro-nome">{jogador.nome}</div>
      <div className="tabuleiro-area">
        <div className={classes} style={{ '--lixo': jogador.lixoPendente }}>
          {jogador.grade.map((linha, y) =>
            linha.map((tipo, x) => (
              <div
                key={`${y}-${x}`}
                className={`celula ${tipo ? `t-${tipo}` : ''} ${flash.has(y) ? 'piscando' : ''}`}
              />
            ))
          )}
        </div>
        {/* Barra lateral: linhas de lixo a caminho. */}
        <div className="medidor-lixo" aria-label="Linhas de lixo pendentes">
          <div className="medidor-lixo-nivel" style={{ height: `${Math.min(jogador.lixoPendente, 10) * 10}%` }} />
        </div>
      </div>
    </div>
  );
}
