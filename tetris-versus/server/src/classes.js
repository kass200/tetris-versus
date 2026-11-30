// Classes lógicas básicas do jogo: Peca, Tabuleiro e Jogador.

export const LARGURA = 10;
export const ALTURA = 20;

const FORMAS = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};

export const TIPOS = Object.keys(FORMAS);

export class Peca {
  constructor(tipo) {
    this.tipo = tipo;
    this.matriz = FORMAS[tipo].map((linha) => [...linha]);
    this.x = Math.floor((LARGURA - this.matriz[0].length) / 2);
    this.y = 0;
  }

  // Rotação horária (todas as matrizes são quadradas).
  matrizGirada() {
    const n = this.matriz.length;
    return Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => this.matriz[n - 1 - c][r])
    );
  }

  celulas() {
    const lista = [];
    this.matriz.forEach((linha, r) =>
      linha.forEach((v, c) => {
        if (v) lista.push({ x: this.x + c, y: this.y + r });
      })
    );
    return lista;
  }
}

export class Tabuleiro {
  constructor() {
    this.grade = Array.from({ length: ALTURA }, () => Array(LARGURA).fill(null));
  }

  colide(matriz, x, y) {
    for (let r = 0; r < matriz.length; r++) {
      for (let c = 0; c < matriz[r].length; c++) {
        if (!matriz[r][c]) continue;
        const gx = x + c;
        const gy = y + r;
        if (gx < 0 || gx >= LARGURA || gy >= ALTURA) return true;
        if (gy >= 0 && this.grade[gy][gx]) return true;
      }
    }
    return false;
  }

  fixar(peca) {
    for (const { x, y } of peca.celulas()) {
      if (y >= 0) this.grade[y][x] = peca.tipo;
    }
  }

  // Remove linhas completas e devolve os índices removidos.
  limparLinhas() {
    const removidas = [];
    this.grade.forEach((linha, i) => {
      if (linha.every(Boolean)) removidas.push(i);
    });
    if (removidas.length) {
      this.grade = this.grade.filter((_, i) => !removidas.includes(i));
      while (this.grade.length < ALTURA) this.grade.unshift(Array(LARGURA).fill(null));
    }
    return removidas;
  }

  // Sobe n linhas de "lixo" (com um buraco aleatório). Devolve true se estourou o topo.
  adicionarLixo(n) {
    let estourou = false;
    for (let i = 0; i < n; i++) {
      const removida = this.grade.shift();
      if (removida.some(Boolean)) estourou = true;
      const buraco = Math.floor(Math.random() * LARGURA);
      this.grade.push(Array.from({ length: LARGURA }, (_, c) => (c === buraco ? null : 'X')));
    }
    return estourou;
  }

  // Quantas linhas (a partir do topo) estão livres.
  linhasLivres() {
    const primeira = this.grade.findIndex((linha) => linha.some(Boolean));
    return primeira === -1 ? ALTURA : primeira;
  }
}

export class Jogador {
  constructor(id, nome, sequencia) {
    this.id = id;
    this.nome = nome;
    this.sequencia = sequencia; // função (indice) => tipo da peça
    this.indice = 0;
    this.tabuleiro = new Tabuleiro();
    this.pontos = 0;
    this.linhas = 0;
    this.nivel = 1;
    this.acumulador = 0;
    this.lixoPendente = 0;
    this.vivo = true;
    this.flash = [];
    this.flashAte = 0;
    this.atual = null;
    this.novaPeca();
  }

  novaPeca() {
    this.atual = new Peca(this.sequencia(this.indice++));
    return !this.tabuleiro.colide(this.atual.matriz, this.atual.x, this.atual.y);
  }

  proximoTipo() {
    return this.sequencia(this.indice);
  }

  mover(dx) {
    const p = this.atual;
    if (!this.tabuleiro.colide(p.matriz, p.x + dx, p.y)) {
      p.x += dx;
      return true;
    }
    return false;
  }

  girar() {
    const p = this.atual;
    const nova = p.matrizGirada();
    for (const dx of [0, -1, 1, -2, 2]) { // pequenos "wall kicks"
      if (!this.tabuleiro.colide(nova, p.x + dx, p.y)) {
        p.matriz = nova;
        p.x += dx;
        return true;
      }
    }
    return false;
  }

  descer() {
    const p = this.atual;
    if (!this.tabuleiro.colide(p.matriz, p.x, p.y + 1)) {
      p.y += 1;
      return true;
    }
    return false;
  }
}
