const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { getCacheStats } = require('../config/cache');
const { SMS_CONFIGURADO } = require('../services/sms');

/**
 * ========================================
 * 🏥 HEALTH CHECK & MONITORING
 * ========================================
 */

/**
 * GET /api/health
 * Health check básico - público
 */
router.get('/', async (req, res) => {
  try {
    // Testar conexão com banco
    await prisma.$queryRaw`SELECT 1`;
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (erro) {
    res.status(503).json({
      status: 'unhealthy',
      erro: 'Falha na conexão com banco de dados',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/health/detailed
 * Health check detalhado - requer autenticação
 */
router.get('/detailed', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      services: {}
    };
    
    // 1. Testar Banco de Dados
    try {
      const startDb = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const dbLatency = Date.now() - startDb;
      
      health.services.database = {
        status: 'up',
        latency: `${dbLatency}ms`,
        type: 'PostgreSQL'
      };
    } catch (erro) {
      health.status = 'degraded';
      health.services.database = {
        status: 'down',
        error: erro.message
      };
    }
    
    // 2. Verificar SMS
    health.services.sms = {
      status: SMS_CONFIGURADO ? 'configured' : 'mock',
      provider: 'MozeSMS',
      senderId: process.env.MOZESMS_SENDER_ID || 'not-set'
    };
    
    // 3. Estatísticas de Cache
    health.services.cache = getCacheStats();
    
    // 4. Memória
    const memUsage = process.memoryUsage();
    health.system = {
      memory: {
        rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
        heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`
      },
      cpu: process.cpuUsage(),
      nodeVersion: process.version,
      platform: process.platform
    };
    
    // 5. Estatísticas do Sistema
    try {
      const [
        totalPedidos,
        pedidosHoje,
        pedidosActivos
      ] = await Promise.all([
        prisma.pedido.count(),
        prisma.pedido.count({
          where: {
            criadoEm: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        }),
        prisma.pedido.count({
          where: {
            status: {
              in: ['aguardando', 'em_preparo', 'pronto']
            }
          }
        })
      ]);
      
      health.statistics = {
        totalPedidos,
        pedidosHoje,
        pedidosActivos
      };
    } catch (erro) {
      health.statistics = {
        error: 'Falha ao buscar estatísticas'
      };
    }
    
    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);
    
  } catch (erro) {
    console.error('Erro no health check:', erro);
    res.status(503).json({
      status: 'unhealthy',
      erro: erro.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/health/metrics
 * Métricas para monitoramento (Prometheus format)
 */
router.get('/metrics', async (req, res) => {
  try {
    const metrics = [];
    
    // Uptime
    metrics.push(`# HELP nodejs_uptime_seconds Node.js uptime in seconds`);
    metrics.push(`# TYPE nodejs_uptime_seconds gauge`);
    metrics.push(`nodejs_uptime_seconds ${process.uptime()}`);
    
    // Memória
    const memUsage = process.memoryUsage();
    metrics.push(`# HELP nodejs_memory_heap_used_bytes Heap used in bytes`);
    metrics.push(`# TYPE nodejs_memory_heap_used_bytes gauge`);
    metrics.push(`nodejs_memory_heap_used_bytes ${memUsage.heapUsed}`);
    
    // Pedidos
    try {
      const pedidosActivos = await prisma.pedido.count({
        where: {
          status: { in: ['aguardando', 'em_preparo', 'pronto'] }
        }
      });
      
      metrics.push(`# HELP pedidos_activos_total Total de pedidos ativos`);
      metrics.push(`# TYPE pedidos_activos_total gauge`);
      metrics.push(`pedidos_activos_total ${pedidosActivos}`);
    } catch (erro) {
      // Ignorar erro de métricas
    }
    
    res.set('Content-Type', 'text/plain');
    res.send(metrics.join('\n'));
    
  } catch (erro) {
    res.status(500).send('# Error generating metrics');
  }
});

/**
 * GET /api/health/cache
 * Estatísticas de cache
 */
router.get('/cache', (req, res) => {
  try {
    const stats = getCacheStats();
    res.json({
      timestamp: new Date().toISOString(),
      cache: stats
    });
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao buscar estatísticas de cache'
    });
  }
});

module.exports = router;
