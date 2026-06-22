-- ========================================
-- 🚀 ÍNDICES PARA OTIMIZAÇÃO DE PERFORMANCE
-- ========================================
-- 
-- Estes índices melhoram significativamente a performance
-- das queries mais frequentes do sistema
--
-- Executar: psql -U postgres -d lanchonete_db -f indices_performance.sql
-- ========================================

-- Verificar índices existentes
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- ========================================
-- TABELA: pedidos
-- ========================================

-- Índice para buscar pedidos por status (query mais frequente)
CREATE INDEX IF NOT EXISTS idx_pedidos_status 
ON pedidos(status);

-- Índice para ordenar por data de criação
CREATE INDEX IF NOT EXISTS idx_pedidos_criado_em 
ON pedidos(criado_em DESC);

-- Índice composto para buscar pedidos ativos por status e data
CREATE INDEX IF NOT EXISTS idx_pedidos_status_criado 
ON pedidos(status, criado_em DESC);

-- Índice para buscar por ticket_num (acompanhamento de pedido)
CREATE INDEX IF NOT EXISTS idx_pedidos_ticket_num 
ON pedidos(ticket_num);

-- Índice para buscar pedidos por mesa
CREATE INDEX IF NOT EXISTS idx_pedidos_mesa_id 
ON pedidos(mesa_id);

-- Índice para relatórios por data
CREATE INDEX IF NOT EXISTS idx_pedidos_entregue_em 
ON pedidos(entregue_em) 
WHERE entregue_em IS NOT NULL;

-- ========================================
-- TABELA: itens_pedido
-- ========================================

-- Índice para buscar itens de um pedido (JOIN frequente)
CREATE INDEX IF NOT EXISTS idx_itens_pedido_pedido_id 
ON itens_pedido(pedido_id);

-- Índice para buscar itens por produto (relatórios)
CREATE INDEX IF NOT EXISTS idx_itens_pedido_produto_id 
ON itens_pedido(produto_id);

-- ========================================
-- TABELA: produtos
-- ========================================

-- Índice para filtrar produtos disponíveis
CREATE INDEX IF NOT EXISTS idx_produtos_disponivel 
ON produtos(disponivel) 
WHERE disponivel = true;

-- Índice para ordenar por categoria e ordem
CREATE INDEX IF NOT EXISTS idx_produtos_categoria_ordem 
ON produtos(categoria, ordem, nome);

-- ========================================
-- TABELA: mesas
-- ========================================

-- Índice para buscar mesa por QR token
CREATE INDEX IF NOT EXISTS idx_mesas_qr_token 
ON mesas(qr_token);

-- Índice para filtrar mesas ativas
CREATE INDEX IF NOT EXISTS idx_mesas_activa 
ON mesas(activa) 
WHERE activa = true;

-- ========================================
-- TABELA: log_sms
-- ========================================

-- Índice para buscar logs por pedido
CREATE INDEX IF NOT EXISTS idx_log_sms_pedido_id 
ON log_sms(pedido_id);

-- Índice para buscar logs por status
CREATE INDEX IF NOT EXISTS idx_log_sms_status 
ON log_sms(status);

-- Índice para ordenar por data de envio
CREATE INDEX IF NOT EXISTS idx_log_sms_enviado_em 
ON log_sms(enviado_em DESC);

-- ========================================
-- TABELA: usuarios
-- ========================================

-- Índice único para email (login)
CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_email 
ON usuarios(email);

-- Índice para filtrar usuários ativos
CREATE INDEX IF NOT EXISTS idx_usuarios_activo 
ON usuarios(activo) 
WHERE activo = true;

-- ========================================
-- 📊 ANÁLISE DE PERFORMANCE
-- ========================================

-- Ver tamanho dos índices
SELECT
    schemaname,
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;

-- Ver uso dos índices
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan AS index_scans,
    idx_tup_read AS tuples_read,
    idx_tup_fetch AS tuples_fetched
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Identificar índices não utilizados
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
  AND idx_scan = 0
  AND indexrelname NOT LIKE '%_pkey'
ORDER BY tablename, indexname;

-- ========================================
-- 🧹 MANUTENÇÃO
-- ========================================

-- Atualizar estatísticas (executar periodicamente)
ANALYZE pedidos;
ANALYZE itens_pedido;
ANALYZE produtos;
ANALYZE mesas;
ANALYZE log_sms;
ANALYZE usuarios;

-- Reindexar (se necessário, em horário de baixo tráfego)
-- REINDEX TABLE pedidos;
-- REINDEX TABLE itens_pedido;

-- ========================================
-- ✅ VERIFICAÇÃO FINAL
-- ========================================

-- Contar índices criados
SELECT 
    COUNT(*) as total_indices,
    COUNT(DISTINCT tablename) as tabelas_indexadas
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE 'idx_%';

-- Mostrar todos os índices criados
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- ========================================
-- 📝 NOTAS
-- ========================================
--
-- 1. Índices melhoram SELECT mas podem tornar INSERT/UPDATE mais lentos
-- 2. Monitorar uso dos índices periodicamente
-- 3. Remover índices não utilizados
-- 4. Executar ANALYZE após mudanças significativas nos dados
-- 5. Considerar VACUUM FULL em produção (horário de baixo tráfego)
--
-- ========================================
