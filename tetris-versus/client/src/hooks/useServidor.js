import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_URL } from '../config.js';

// Conexão WebSocket com o backend. O front só envia ações e guarda o estado recebido.
export function useServidor() {
  const wsRef = useRef(null);
  const [conectado, setConectado] = useState(false);
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    ws.onopen = () => setConectado(true);
    ws.onclose = () => {
      setConectado(false);
      setEstado(null);
    };
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.tipo === 'estado') {
        setErro('');
        setEstado(msg);
      } else if (msg.tipo === 'erro') {
        setErro(msg.mensagem);
      }
    };
    return () => ws.close();
  }, []);

  const enviar = useCallback((msg) => {
    if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify(msg));
  }, []);

  return { conectado, estado, erro, enviar };
}
