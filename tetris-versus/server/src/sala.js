import { Partida } from './partida.js';
import { salvarPartida } from './db.js';

// Sala: agrupa até 2 jogadores (conexões WebSocket) e controla o ciclo espera -> jogando -> fim.
export class Sala {
  constructor(codigo) {
    this.codigo = codigo;
    this.membros = []; // { id, nome, ws }
    this.status = 'espera';
    this.partida = null;
  }

  get cheia() {
    return this.membros.length >= 2;
  }

  adicionar(membro) {
    this.membros.push(membro);
    this.enviarEstado();
  }

  podeIniciar(id) {
    return this.status !== 'jogando' && this.membros.length === 2 && this.membros[0].id === id;
  }

  iniciar() {
    this.status = 'jogando';
    this.partida = new Partida(
      this.membros,
      () => this.enviarEstado(),
      (resultado) => {
        this.status = 'fim';
        salvarPartida(resultado);
      }
    );
    this.partida.iniciar();
    this.enviarEstado();
  }

  voltarParaEspera() {
    if (this.status !== 'fim') return;
    this.status = 'espera';
    this.partida = null;
    this.enviarEstado();
  }

  remover(id) {
    const saiu = this.membros.find((m) => m.id === id);
    this.membros = this.membros.filter((m) => m.id !== id);
    if (this.partida && this.status === 'jogando') {
      const restante = this.membros[0];
      if (restante) this.partida.encerrar(restante.id, `${saiu?.nome} desconectou`);
      else this.partida.parar();
    }
    if (this.status === 'fim') this.status = 'espera';
    if (this.status === 'espera') this.partida = null;
    this.enviarEstado();
  }

  get vazia() {
    return this.membros.length === 0;
  }

  enviarEstado() {
    const base = {
      tipo: 'estado',
      codigo: this.codigo,
      status: this.status,
      membros: this.membros.map((m) => ({ id: m.id, nome: m.nome })),
      partida: this.partida ? this.partida.snapshot() : null,
    };
    for (const m of this.membros) {
      if (m.ws.readyState === 1) m.ws.send(JSON.stringify({ ...base, meuId: m.id }));
    }
  }
}
