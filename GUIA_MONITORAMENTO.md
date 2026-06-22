# 📊 GUIA DE MONITORAMENTO - LANCHONETE DIGITAL

## 🎯 Visão Geral

Este guia explica como monitorar a saúde e performance do sistema em produção.

---

## 🏥 HEALTH CHECKS

### 1. Health Check Básico

**Endpoint:** `GET /health` ou `GET /api/health`

**Uso:** Verificação rápida se o servidor está respondendo

```bash
curl http://localhost:3000/health
```

**Resposta:**
```json
{
  "status": "healthy",
  "timestamp": "2026-05-26T10:30:00.000Z",
  "uptime": 3600,
  "environment": "production"
}
```

**Status Codes:**
- `200`: Sistema saudável
- `503`: Sistema com problemas

---

### 2. Health Check Detalhado

**Endpoint:** `GET /api/health/detailed`

**Uso:** Verificação completa de todos os serviços

```bash
curl http://localhost:3000/api/health/detailed
```

**Resposta:**
```json
{
  "status": "healthy",
  "timestamp": "2026-05-26T10:30:00.000Z",
  "uptime": 3600,
  "environment": "production",
  "services": {
    "database": {
      "status": "up",
      "latency": "15ms",
      "type": "PostgreSQL"
    },
    "sms": {
      "status": "configured",
      "provider": "MozeSMS",
      "senderId": "LanchFatima"
    },
    "cache": {
      "produtos": {
        "keys": 5,
        "hits": 1250,
        "misses": 50,
        "hitRate": "96.15%"
      },
      "mesas": {
        "keys": 10,
        "hits": 800,
        "misses": 20,
        "hitRate": "97.56%"
      }
    }
  },
  "system": {
    "memory": {
      "rss": "180MB",
      "heapUsed": "120MB",
      "heapTotal": "150MB"
    },
    "nodeVersion": "v20.x.x",
    "platform": "linux"
  },
  "statistics": {
    "totalPedidos": 1523,
    "pedidosHoje": 45,
    "pedidosActivos": 3
  }
}
```

---

### 3. Estatísticas de Cache

**Endpoint:** `GET /api/health/cache`

**Uso:** Monitorar eficiência do cache

```bash
curl http://localhost:3000/api/health/cache
```

**Resposta:**
```json
{
  "timestamp": "2026-05-26T10:30:00.000Z",
  "cache": {
    "produtos": {
      "keys": 5,
      "hits": 1250,
      "misses": 50,
      "hitRate": "96.15%"
    },
    "mesas": {
      "keys": 10,
      "hits": 800,
      "misses": 20,
      "hitRate": "97.56%"
    },
    "stats": {
      "keys": 3,
      "hits": 450,
      "misses": 10,
      "hitRate": "97.83%"
    }
  }
}
```

**Interpretação:**
- **hitRate > 90%**: Excelente
- **hitRate 70-90%**: Bom
- **hitRate < 70%**: Considerar ajustar TTL

---

### 4. Métricas Prometheus

**Endpoint:** `GET /api/health/metrics`

**Uso:** Integração com Prometheus/Grafana

```bash
curl http://localhost:3000/api/health/metrics
```

**Resposta:**
```
# HELP nodejs_uptime_seconds Node.js uptime in seconds
# TYPE nodejs_uptime_seconds gauge
nodejs_uptime_seconds 3600

# HELP nodejs_memory_heap_used_bytes Heap used in bytes
# TYPE nodejs_memory_heap_used_bytes gauge
nodejs_memory_heap_used_bytes 125829120

# HELP pedidos_activos_total Total de pedidos ativos
# TYPE pedidos_activos_total gauge
pedidos_activos_total 3
```

---

## 📈 MONITORAMENTO CONTÍNUO

### Opção 1: Script de Monitoramento Simples

Criar arquivo `monitor.sh`:

```bash
#!/bin/bash

# Monitorar health a cada 30 segundos
while true; do
  echo "=== $(date) ==="
  
  # Health check
  STATUS=$(curl -s http://localhost:3000/health | jq -r '.status')
  echo "Status: $STATUS"
  
  # Uptime
  UPTIME=$(curl -s http://localhost:3000/health | jq -r '.uptime')
  echo "Uptime: ${UPTIME}s"
  
  # Pedidos ativos
  ACTIVOS=$(curl -s http://localhost:3000/api/health/detailed | jq -r '.statistics.pedidosActivos')
  echo "Pedidos Ativos: $ACTIVOS"
  
  echo ""
  sleep 30
done
```

**Executar:**
```bash
chmod +x monitor.sh
./monitor.sh
```

---

### Opção 2: UptimeRobot (Gratuito)

1. Acesse: https://uptimerobot.com/
2. Criar conta gratuita
3. Adicionar monitor:
   - **Type:** HTTP(s)
   - **URL:** https://seu-dominio.com/health
   - **Interval:** 5 minutos
   - **Alert:** Email quando down

**Vantagens:**
- Gratuito até 50 monitores
- Alertas por email
- Dashboard público
- Histórico de uptime

---

### Opção 3: Render Health Checks (Automático)

Se hospedado no Render, configurar em `render.yaml`:

```yaml
services:
  - type: web
    name: lanchonete-api
    env: node
    healthCheckPath: /health
    autoDeploy: true
```

---

## 🚨 ALERTAS E NOTIFICAÇÕES

### 1. Alertas por Email

Usar serviço como:
- **UptimeRobot**: Gratuito
- **Pingdom**: Pago
- **StatusCake**: Freemium

### 2. Alertas por SMS

Integrar com MozeSMS para alertas críticos:

```javascript
// backend/src/utils/alertas.js
const { enviarSms } = require('../services/sms');

async function alertarAdmin(mensagem) {
  const adminPhone = process.env.ADMIN_PHONE;
  if (adminPhone) {
    await enviarSms(adminPhone, `[ALERTA] ${mensagem}`);
  }
}    

// Usar em casos críticos
if (dbStatus === 'down') {
  await alertarAdmin('Banco de dados offline!');
}
```

### 3. Alertas por WhatsApp

Usar API do WhatsApp Business ou serviços como:
- Twilio
- MessageBird
- Vonage

---

## 📊 MÉTRICAS IMPORTANTES

### 1. Performance

| Métrica | Valor Ideal | Ação se Exceder |
|---------|-------------|-----------------|
| Tempo de Resposta API | < 200ms | Otimizar queries |
| Uptime | > 99.5% | Investigar crashes |
| Taxa de Erro | < 1% | Revisar logs |
| Uso de Memória | < 500MB | Verificar memory leaks |
| Uso de CPU | < 70% | Escalar recursos |

### 2. Banco de Dados

| Métrica | Valor Ideal | Ação se Exceder |
|---------|-------------|-----------------|
| Conexões Ativas | < 15 | Verificar connection pool |
| Query Time | < 50ms | Adicionar índices |
| Tamanho DB | Monitorar | Arquivar dados antigos |

### 3. Cache

| Métrica | Valor Ideal | Ação se Exceder |
|---------|-------------|-----------------|
| Hit Rate | > 90% | Ajustar TTL |
| Memória Cache | < 100MB | Limpar cache antigo |

---

## 🔍 LOGS E DEBUGGING

### 1. Ver Logs em Tempo Real

**Desenvolvimento:**
```bash
cd backend
npm run dev
```

**Produção (Render):**
```bash
# Via dashboard Render
# Ou via CLI:
render logs -s lanchonete-api --tail
```

### 2. Logs Estruturados

Adicionar Winston para logs profissionais:

```bash
npm install winston --prefix backend
```

```javascript
// backend/src/config/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

---

## 📱 DASHBOARD DE MONITORAMENTO

### Opção 1: Grafana + Prometheus (Avançado)

1. **Instalar Prometheus**
2. **Configurar scraping:**
```yaml
scrape_configs:
  - job_name: 'lanchonete-api'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/api/health/metrics'
```

3. **Instalar Grafana**
4. **Criar dashboards**

### Opção 2: Dashboard Simples (HTML)

Criar `public/dashboard.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Lanchonete - Monitoramento</title>
  <script>
    async function atualizarStatus() {
      const res = await fetch('/api/health/detailed');
      const data = await res.json();
      
      document.getElementById('status').textContent = data.status;
      document.getElementById('uptime').textContent = 
        Math.floor(data.uptime / 3600) + 'h';
      document.getElementById('pedidos').textContent = 
        data.statistics.pedidosActivos;
    }
    
    setInterval(atualizarStatus, 5000);
    atualizarStatus();
  </script>
</head>
<body>
  <h1>Status do Sistema</h1>
  <p>Status: <span id="status">-</span></p>
  <p>Uptime: <span id="uptime">-</span></p>
  <p>Pedidos Ativos: <span id="pedidos">-</span></p>
</body>
</html>
```

---

## 🎯 CHECKLIST DE MONITORAMENTO

### Diário
- [ ] Verificar uptime (deve ser 100%)
- [ ] Verificar pedidos ativos
- [ ] Verificar logs de erro

### Semanal
- [ ] Analisar hit rate do cache
- [ ] Verificar uso de memória
- [ ] Revisar tempo de resposta médio
- [ ] Verificar taxa de erro

### Mensal
- [ ] Analisar tendências de performance
- [ ] Revisar alertas recebidos
- [ ] Otimizar queries lentas
- [ ] Arquivar dados antigos

---

## 📞 SUPORTE

**Em caso de problemas:**

1. Verificar `/api/health/detailed`
2. Revisar logs do servidor
3. Verificar status do banco de dados
4. Contactar suporte técnico

**Contactos de Emergência:**
- Admin: [SEU_TELEFONE]
- Suporte Render: https://render.com/support
- Suporte MozeSMS: +258 84 303 0330

---

**Última Atualização:** 26 de Maio de 2026  
**Versão:** 1.0
