import { useServidor } from './hooks/useServidor.js';
import Inicio from './componentes/Inicio.jsx';
import Jogo from './componentes/Jogo.jsx';

// Duas "páginas": Inicio (configuração) e Jogo. Quem decide é o estado vindo do servidor.
export default function App() {
  const { conectado, estado, erro, enviar } = useServidor();

  if (!estado) {
    return <Inicio conectado={conectado} erro={erro} enviar={enviar} />;
  }
  return <Jogo estado={estado} enviar={enviar} />;
}
