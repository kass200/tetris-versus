// Partida: toda a inteligência do jogo (regras, pontuação, queda, lixo, fim).
import { Jogador, TIPOS, LARGURA, ALTURA } from './classes.js';
import { FORMAS_PREVIA } from './previa.js';

const TICK_MS = 50;
const PONTOS_LINHAS = [0, 100, 300, 500, 800];
const LIXO_ENVIADO = [0, 0, 1, 2, 4];

function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Partida {
  constructor(membros, aoMudar, aoFim) {
    this.aoMudar = aoMudar;
    this.aoFim = aoFim;
    this.fila = [];
    const sequencia = (i) => {
      while (this.fila.length <= i) this.fila.push(...embaralhar(TIPOS));
      return this.fila[i];
    };
    // Os dois jogadores recebem a mesma sequência de peças (jogo justo).
    this.jogadores = membros.map((m) => new Jogador(m.id, m.nome, sequencia));
    this.eventos = [];
    this.contadorEventos = 0;
    this.vencedorId = null;
    this.motivoFim = null;
    this.timer = null;
  }

  iniciar() {
    this.log('A partida começou!');
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  parar() {
    clearInterval(this.timer);
    this.timer = null;
  }

  get terminou() {
    return this.vencedorId !== null;
  }

  log(texto) {
    this.eventos.push({ id: ++this.contadorEventos, texto });
    if (this.eventos.length > 8) this.eventos.shift();
  }

  oponente(j) {
    return this.jogadores.find((x) => x.id !== j.id);
  }

  tick() {
    if (this.terminou) return;
    for (const j of this.jogadores) {
      if (!j.vivo || this.terminou) continue;
      j.acumulador += TICK_MS;
      const intervalo = Math.max(100, 800 - (j.nivel - 1) * 70);
      if (j.acumulador >= intervalo) {
        j.acumulador = 0;
        if (!j.descer()) this.travar(j);
      }
    }
    this.aoMudar();
  }

  // Ação vinda do front-end. O servidor valida tudo.
  acao(idJogador, nome) {
    const j = this.jogadores.find((x) => x.id === idJogador);
    if (!j || !j.vivo || this.terminou) return;
    switch (nome) {
      case 'esquerda': j.mover(-1); break;
      case 'direita': j.mover(1); break;
      case 'girar': j.girar(); break;
      case 'descer':
        if (j.descer()) j.pontos += 1;
        else this.travar(j);
        j.acumulador = 0;
        break;
      case 'queda':
        while (j.descer()) j.pontos += 2;
        this.travar(j);
        break;
      default: return;
    }
    this.aoMudar();
  }

  travar(j) {
    j.tabuleiro.fixar(j.atual);
    const removidas = j.tabuleiro.limparLinhas();
    const n = removidas.length;
    if (n) {
      j.pontos += PONTOS_LINHAS[n] * j.nivel;
      j.linhas += n;
      j.nivel = 1 + Math.floor(j.linhas / 10);
      j.flash = removidas;
      j.flashAte = Date.now() + 350;
      this.log(`${j.nome} limpou ${n} linha${n > 1 ? 's' : ''}`);

      // Linhas limpas primeiro anulam o lixo que eu ia receber; o resto vai ao oponente.
      let enviar = LIXO_ENVIADO[n];
      const anulado = Math.min(enviar, j.lixoPendente);
      j.lixoPendente -= anulado;
      enviar -= anulado;
      if (enviar > 0) {
        const op = this.oponente(j);
        op.lixoPendente += enviar;
        this.log(`${op.nome} vai receber ${enviar} linha${enviar > 1 ? 's' : ''} de lixo`);
      }
    } else if (j.lixoPendente > 0) {
      // Sem limpar linhas, o lixo pendente sobe no tabuleiro.
      const qtd = j.lixoPendente;
      j.lixoPendente = 0;
      const estourou = j.tabuleiro.adicionarLixo(qtd);
      this.log(`${j.nome} recebeu ${qtd} linha${qtd > 1 ? 's' : ''} de lixo`);
      if (estourou) return this.perdeu(j);
    }

    if (!j.novaPeca()) this.perdeu(j);
  }

  perdeu(j) {
    j.vivo = false;
    this.encerrar(this.oponente(j).id, `${j.nome} estourou o tabuleiro`);
  }

  encerrar(idVencedor, motivo) {
    if (this.terminou) return;
    this.vencedorId = idVencedor;
    this.motivoFim = motivo;
    this.parar();
    const vencedor = this.jogadores.find((j) => j.id === idVencedor);
    this.log(`Fim! ${vencedor.nome} venceu`);
    this.aoFim({ vencedor, perdedor: this.oponente(vencedor) });
    this.aoMudar();
  }

  // Visão para o front: grade com a peça ativa já desenhada.
  snapshot() {
    const agora = Date.now();
    return {
      vencedorId: this.vencedorId,
      motivoFim: this.motivoFim,
      eventos: this.eventos,
      jogadores: this.jogadores.map((j) => {
        const grade = j.tabuleiro.grade.map((l) => [...l]);
        if (j.vivo) {
          for (const { x, y } of j.atual.celulas()) {
            if (y >= 0 && y < ALTURA && x >= 0 && x < LARGURA) grade[y][x] = j.atual.tipo;
          }
        }
        return {
          id: j.id,
          nome: j.nome,
          pontos: j.pontos,
          linhas: j.linhas,
          nivel: j.nivel,
          vivo: j.vivo,
          lixoPendente: j.lixoPendente,
          perigo: j.tabuleiro.linhasLivres() <= 5,
          flash: agora < j.flashAte ? j.flash : [],
          proxima: FORMAS_PREVIA[j.proximoTipo()],
          proximaTipo: j.proximoTipo(),
          grade,
        };
      }),
    };
  }
}
