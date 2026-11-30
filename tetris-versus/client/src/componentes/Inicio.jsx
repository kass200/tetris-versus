import { useEffect, useState } from 'react';
import { API_URL } from '../config.js';
import Ranking from './Ranking.jsx';

export default function Inicio({ conectado, erro, enviar }) {
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [ranking, setRanking] = useState([]);
  const [erroRanking, setErroRanking] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/ranking`)
      .then((r) => {
        if (!r.ok) throw new Error('Ranking indisponível');
        return r.json();
      })
      .then(setRanking)
      .catch(() => setErroRanking(true));
  }, []);

  const criar = () => enviar({ tipo: 'criar', nome });
  const entrar = () => enviar({ tipo: 'entrar', nome, codigo });

  return (
    <main className="inicio">
      <section className="inicio-painel">
        <h1 className="logo">
          <span className="logo-bloco b-t">T</span>
          <span className="logo-bloco b-e">E</span>
          <span className="logo-bloco b-t2">T</span>
          <span className="logo-bloco b-r">R</span>
          <span className="logo-bloco b-i">I</span>
          <span className="logo-bloco b-s">S</span>
          <span className="logo-sub">versus</span>
        </h1>

        <label className="campo">
          Seu nome
          <input
            value={nome}
            maxLength={16}
            placeholder="Como você quer ser chamado?"
            onChange={(e) => setNome(e.target.value)}
          />
        </label>

        <div className="inicio-acoes">
          <button className="botao botao-principal" disabled={!conectado || !nome.trim()} onClick={criar}>
            Criar sala
          </button>
        </div>

        <div className="separador">ou entre na sala de um amigo</div>

        <div className="inicio-entrar">
          <input
            className="codigo-input"
            value={codigo}
            maxLength={4}
            placeholder="CÓDIGO"
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          />
          <button
            className="botao"
            disabled={!conectado || !nome.trim() || codigo.length < 4}
            onClick={entrar}
          >
            Entrar na sala
          </button>
        </div>

        {erro && <p className="aviso-erro">{erro}</p>}
        {!conectado && <p className="aviso">Conectando ao servidor… o primeiro acesso pode levar até um minuto.</p>}
      </section>

      <section className="inicio-ranking">
        <h2>Últimas partidas</h2>
        {erroRanking ? <p className="aviso-erro">Não foi possível carregar o ranking.</p> : <Ranking partidas={ranking} />}
      </section>
    </main>
  );
}
