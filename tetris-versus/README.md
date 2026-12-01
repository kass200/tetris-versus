# Tetris Versus

Jogo multiplayer de Tetris para duas pessoas em computadores diferentes. A
interface é feita em React; o servidor é a autoridade da partida e mantém os
dois jogadores sincronizados por WebSocket.

## Como os requisitos são atendidos

- **React sem manipulação manual da interface:** tabuleiros, placar, controles e
  telas são renderizados por componentes React. `document.getElementById` é usado
  somente no ponto padrão de inicialização do React (`client/src/main.jsx`).
- **Lógica central no backend:** `server/src/partida.js` aplica queda, colisões,
  rotação, pontuação, limpeza de linhas, lixo e condição de vitória. O cliente
  envia apenas ações; não decide o resultado do jogo.
- **Multiplayer em computadores diferentes:** `server/src/index.js` cria salas
  e recebe conexões WebSocket; `server/src/sala.js` distribui o estado da partida
  aos dois jogadores. O servidor publica atualizações a cada 50 ms.

## Instalação e execução

É necessário ter Node.js 18 ou superior. Na pasta deste repositório, instale as
dependências uma vez:

```bash
npm ci --prefix server
npm ci --prefix client
```

Inicie cada processo em um terminal separado:

```bash
npm start --prefix server
```

```bash
npm run dev --prefix client
```

No mesmo computador, abra `http://localhost:5174` em duas abas, crie uma sala
em uma e entre com o código na outra.

## Jogar em computadores diferentes na mesma rede

1. No computador que hospedará a partida, descubra o endereço IP local (por
   exemplo, `192.168.1.10`) e inicie servidor e cliente como acima.
2. Libere as portas TCP **3001** (servidor) e **5174** (interface) no firewall.
3. No outro computador, abra `http://192.168.1.10:5174` (substitua pelo IP do
   computador que hospeda). O cliente usa automaticamente esse mesmo host para
   conectar ao backend nas portas 3001, por WebSocket e HTTP.
4. Crie a sala em um computador e entre usando o código no outro.

O arquivo `client/.env.example` é opcional. Copie-o para `client/.env` apenas
se precisar apontar para um backend em outro endereço; ajuste `VITE_WS_URL` e
`VITE_API_URL` antes de iniciar ou reconstruir o cliente. Em HTTPS, use `wss://`
e `https://`.

O ranking usa PostgreSQL/Neon. O jogo funciona sem `DATABASE_URL`, mas não salva
partidas. Para conferir o build do front e a sintaxe do backend, execute
`npm run build` na raiz do repositório.

## Backend alternativo em Java/Spring Boot

O projeto inclui `server-spring/`, uma implementação Java do mesmo contrato do
backend Node: HTTP `GET /` e `GET /api/ranking`, mais WebSocket na URL base. Ela
mantém os mesmos tipos de mensagens (`criar`, `entrar`, `iniciar`, `acao` e
`revanche`) e o mesmo formato de estado, para o frontend permanecer igual.

O backend Java requer Java 21 e Maven. Na pasta do repositório:

```bash
cd server-spring
mvn spring-boot:run
```

Ele usa a porta `3002` localmente (ou `PORT` quando definido pelo ambiente). Para
usar esse backend no front local, configure `client/.env` com:

```dotenv
VITE_API_URL=http://localhost:3002
VITE_WS_URL=ws://localhost:3002
```

Reinicie o Vite após mudar as URLs. No Render, o backend Java pode ser publicado
como Web Service Docker com **Root Directory** `tetris-versus/server-spring` e
Dockerfile `Dockerfile`. Depois, altere somente as URLs `VITE_API_URL` e
`VITE_WS_URL` do Static Site para a URL HTTPS/WSS do serviço Java e faça novo
deploy. O serviço Node e o Java são alternativas: o site se conecta ao que as
URLs apontarem.

## Publicar no Render

O repositório guarda o aplicativo dentro da pasta `tetris-versus/`. Você pode
criar os dois serviços manualmente no Render, na ordem abaixo. Conecte ambos à
mesma conta GitHub e à branch que contém este projeto.

### 1. Publicar o backend

No Render, escolha **New > Web Service** e configure:

- **Root Directory:** `tetris-versus/server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Type:** Free para demonstração

Não precisa configurar `DATABASE_URL` para jogar. Sem essa variável, a partida
multiplayer funciona e apenas o ranking deixa de ser salvo. Depois do deploy,
copie a URL pública do backend, por exemplo `https://meu-servidor.onrender.com`.
O backend já usa `process.env.PORT`, como o Render exige, e aceita WebSocket.

### 2. Publicar a interface React

No Render, escolha **New > Static Site**, conecte o mesmo repositório e configure:

- **Root Directory:** `tetris-versus/client`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variables** (use a URL real do backend):
  - `VITE_WS_URL` = `wss://meu-servidor.onrender.com`
  - `VITE_API_URL` = `https://meu-servidor.onrender.com`

As variáveis `VITE_` são incorporadas durante o build. Salve-as e faça um novo
deploy do site caso tenha adicionado ou alterado os valores após o primeiro build.
Abra a URL pública do site e compartilhe com o outro jogador.

### Blueprint opcional

Também é possível usar o Blueprint incluído. Como o arquivo está dentro da
pasta do app, informe `tetris-versus/render.yaml` como caminho do Blueprint.
Ele define o frontend, o backend Node e o backend Java. Os `rootDir` já estão
configurados para a estrutura deste repositório. Para o ranking persistente,
informe `DATABASE_URL`; sem banco, deixe o ranking desativado. Para alternar o
backend usado pelo frontend, atualize as duas URLs no Static Site e reconstrua-o.

Serviços gratuitos do Render podem hibernar após 15 minutos sem tráfego e levar
cerca de um minuto para voltar. Durante esse primeiro acesso, o jogo pode demorar
a conectar. O tráfego WebSocket é aceito pelo Render.
