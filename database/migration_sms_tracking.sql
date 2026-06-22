-- ========================================
-- 📱 MIGRATION: Adicionar Tracking de SMS
-- ========================================
-- Data: 2026-05-18
-- Descrição: Adiciona campos para rastreamento de SMS MozeSMS

-- 1. Adicionar campo de timestamp de envio de SMS na tabela pedidos
ALTER TABLE pedidos 
ADD COLUMN IF NOT EXISTS sms_enviado_em TIMESTAMP;

COMMENT ON COLUMN pedidos.sms_enviado_em IS 'Data e hora em que o SMS foi enviado';

-- 2. Adicionar campos de tracking na tabela log_sms
ALTER TABLE log_sms 
ADD COLUMN IF NOT EXISTS message_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS custo DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS segmentos INTEGER;

COMMENT ON COLUMN log_sms.message_id IS 'ID único da mensagem retornado pelo MozeSMS';
COMMENT ON COLUMN log_sms.custo IS 'Custo do SMS em MZN';
COMMENT ON COLUMN log_sms.segmentos IS 'Número de segmentos SMS (1 segmento = 160 chars GSM-7 ou 70 chars Unicode)';

-- 3. Criar índice para busca rápida por message_id
CREATE INDEX IF NOT EXISTS log_sms_message_id_idx ON log_sms(message_id);

-- 4. Atualizar status possíveis no log_sms (adicionar 'mock')
-- Valores possíveis: 'enviado', 'falhou', 'mock'

-- ========================================
-- ✅ VERIFICAÇÃO
-- ========================================

-- Verificar estrutura da tabela pedidos
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'pedidos' 
  AND column_name IN ('sms_opt_in', 'telefone_sms', 'sms_enviado', 'sms_enviado_em')
ORDER BY ordinal_position;

-- Verificar estrutura da tabela log_sms
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'log_sms'
ORDER BY ordinal_position;

-- Verificar índices criados
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'log_sms';

-- ========================================
-- 📊 CONSULTAS ÚTEIS
-- ========================================

-- Ver últimos SMS enviados
SELECT 
  id,
  pedido_id,
  telefone,
  LEFT(mensagem, 50) as mensagem_preview,
  status,
  message_id,
  custo,
  segmentos,
  enviado_em
FROM log_sms
ORDER BY enviado_em DESC
LIMIT 10;

-- Ver pedidos com SMS enviado
SELECT 
  ticket_num,
  telefone_sms,
  sms_enviado,
  sms_enviado_em,
  status,
  criado_em
FROM pedidos
WHERE sms_opt_in = true
ORDER BY criado_em DESC
LIMIT 10;

-- Estatísticas de SMS
SELECT 
  status,
  COUNT(*) as total,
  SUM(custo) as custo_total,
  SUM(segmentos) as segmentos_totais
FROM log_sms
GROUP BY status
ORDER BY total DESC;

-- ========================================
-- 🎉 MIGRATION CONCLUÍDA
-- ========================================
