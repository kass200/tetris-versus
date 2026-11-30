const protocoloHttp = window.location.protocol === 'https:' ? 'https:' : 'http:';
const protocoloWs = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const host = window.location.hostname;

export const WS_URL = import.meta.env.VITE_WS_URL || `${protocoloWs}//${host}:3001`;
export const API_URL = import.meta.env.VITE_API_URL || `${protocoloHttp}//${host}:3001`;
