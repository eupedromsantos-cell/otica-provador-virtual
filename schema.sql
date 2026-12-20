-- Banco D1 da Ótica Kairós (Cloudflare). Rodar uma vez:
--   npx wrangler d1 execute kairos --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,          -- visita, produto, favorito, provador, whatsapp, filtro, compartilhar
  pagina TEXT,
  produto TEXT,
  fluxo TEXT,                  -- A, B, B2, C, D, E
  ref TEXT,                    -- código KR da visita
  origem TEXT,                 -- utm_source ou site de origem
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS eventos_tipo_data ON eventos (tipo, criado_em);
CREATE INDEX IF NOT EXISTS eventos_ref ON eventos (ref);

-- Atendimentos: a equipe registra o código KR que chegou no WhatsApp.
CREATE TABLE IF NOT EXISTS atendimentos (
  ref TEXT PRIMARY KEY,
  situacao TEXT NOT NULL DEFAULT 'conversa',   -- conversa, venda
  valor REAL,
  observacao TEXT,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT
);
