// Neon (PostgreSQL). Se DATABASE_URL não existir, o jogo funciona sem ranking.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const arquivosEnv = ['.env', '.env.local'].map((nome) =>
  fileURLToPath(new URL(`../../${nome}`, import.meta.url))
);
const arquivoEnv = arquivosEnv.find(existsSync);
if (arquivoEnv) dotenv.config({ path: arquivoEnv });

const url = process.env.DATABASE_URL;
const connectionString = url ? new URL(url) : null;
if (connectionString?.searchParams.get('sslmode') === 'require') {
  connectionString.searchParams.set('sslmode', 'verify-full');
}
const pool = url
  ? new pg.Pool({ connectionString: connectionString.href, max: 3 })
  : null;

export async function iniciarBanco() {
  if (!pool) {
    console.log('DATABASE_URL não definida: ranking desativado.');
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS partidas (
      id SERIAL PRIMARY KEY,
      vencedor TEXT NOT NULL,
      perdedor TEXT NOT NULL,
      pontos_vencedor INT NOT NULL,
      pontos_perdedor INT NOT NULL,
      criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
}

export async function salvarPartida({ vencedor, perdedor }) {
  if (!pool) return;
  try {
    await pool.query(
      'INSERT INTO partidas (vencedor, perdedor, pontos_vencedor, pontos_perdedor) VALUES ($1,$2,$3,$4)',
      [vencedor.nome, perdedor.nome, vencedor.pontos, perdedor.pontos]
    );
  } catch (e) {
    console.error('Erro ao salvar partida:', e.message);
  }
}

export async function ultimasPartidas() {
  if (!pool) return [];
  const { rows } = await pool.query(
    'SELECT id, vencedor, perdedor, pontos_vencedor, pontos_perdedor, criada_em FROM partidas ORDER BY id DESC LIMIT 10'
  );
  return rows;
}
