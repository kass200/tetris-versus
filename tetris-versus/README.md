# Tetris Versus

Tetris para dois jogadores em computadores diferentes. O **servidor** decide tudo
(queda das peças, regras, pontuação, linhas de lixo, vencedor). O **front React**
só envia ações (esquerda, direita, girar, descer, queda) e desenha o estado recebido.

## Rodar localmente
```bash
# terminal 1
cd server && npm install && npm start      # porta 3001

# terminal 2
cd client && npm install && cp .env.example .env && npm run dev
```
Abra http://localhost:5174 em duas abas. Para jogar em computadores diferentes
na mesma rede, configure `VITE_WS_URL=ws://IP_DO_SERVIDOR:3001` e
`VITE_API_URL=http://IP_DO_SERVIDOR:3001` no `client/.env`; no outro computador,
acesse `http://IP_DO_SERVIDOR:5174`. O servidor Vite já escuta na rede local.

Sem `DATABASE_URL` o jogo funciona normalmente, só não grava o ranking.

## Deploy
1. **Neon**: crie um projeto e copie a connection string (`postgresql://...`). A tabela é criada sozinha.
2. **GitHub**: suba esta pasta (com `render.yaml` na raiz).
3. **Render**: New > Blueprint > escolha o repositório.
   - No serviço `tetris-versus-servidor`, defina `DATABASE_URL` (Neon).
   - Faça o deploy do backend, copie a URL e, no `tetris-versus`, defina
     `VITE_WS_URL=wss://SEU-BACKEND.onrender.com` e `VITE_API_URL=https://SEU-BACKEND.onrender.com`.
   - Refaça o deploy do front (as variáveis VITE_ entram na hora do build).
