import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Sala } from './sala.js';
import { iniciarBanco, ultimasPartidas } from './db.js';

const PORTA = process.env.PORT || 3001;
const salas = new Map();

function gerarCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let codigo;
  do {
    codigo = Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
  } while (salas.has(codigo));
  return codigo;
}

const servidor = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/api/ranking') {
    res.setHeader('Content-Type', 'application/json');
    try {
      res.end(JSON.stringify(await ultimasPartidas()));
    } catch (e) {
      console.error('Erro ao ler ranking:', e.message);
      res.statusCode = 503;
      res.end(JSON.stringify({ erro: 'Ranking indisponível no momento.' }));
    }
  } else {
    res.setHeader('Content-Type', 'text/plain');
    res.end('Tetris Versus - servidor ativo');
  }
});

const wss = new WebSocketServer({ server: servidor });

function erro(ws, mensagem) {
  ws.send(JSON.stringify({ tipo: 'erro', mensagem }));
}

function nomeValido(nome) {
  return String(nome || '').trim().slice(0, 16);
}

wss.on('connection', (ws) => {
  const id = randomUUID();
  let sala = null;

  ws.on('message', (dados) => {
    let msg;
    try { msg = JSON.parse(dados); } catch { return; }

    switch (msg.tipo) {
      case 'criar': {
        const nome = nomeValido(msg.nome);
        if (!nome) return erro(ws, 'Digite seu nome.');
        sala = new Sala(gerarCodigo());
        salas.set(sala.codigo, sala);
        sala.adicionar({ id, nome, ws });
        break;
      }
      case 'entrar': {
        const nome = nomeValido(msg.nome);
        if (!nome) return erro(ws, 'Digite seu nome.');
        const alvo = salas.get(String(msg.codigo || '').trim().toUpperCase());
        if (!alvo) return erro(ws, 'Sala não encontrada. Confira o código.');
        if (alvo.cheia) return erro(ws, 'Essa sala já tem dois jogadores.');
        sala = alvo;
        sala.adicionar({ id, nome, ws });
        break;
      }
      case 'iniciar':
        if (sala && sala.podeIniciar(id)) sala.iniciar();
        break;
      case 'acao':
        if (sala?.partida && sala.status === 'jogando') sala.partida.acao(id, msg.acao);
        break;
      case 'revanche':
        sala?.voltarParaEspera();
        break;
    }
  });

  ws.on('close', () => {
    if (!sala) return;
    sala.remover(id);
    if (sala.vazia) salas.delete(sala.codigo);
  });
});

iniciarBanco()
  .catch((e) => console.error('Banco indisponível:', e.message))
  .finally(() => servidor.listen(PORTA, () => console.log(`Servidor na porta ${PORTA}`)));
