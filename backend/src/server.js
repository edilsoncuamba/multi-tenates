const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.BASE_URL 
      : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE']
  }
});

// Middlewares globais
app.use(helmet());
app.use(cors({
  origin: function (origin, callback) {
    // Permitir requests sem origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Lista de origins permitidos
    const allowedOrigins = [
      'https://lanchonete-cliente.netlify.app',
      'https://lanchonete-painel.netlify.app',
      'http://localhost:5173',
      'http://localhost:5174'
    ];
    
    // Permitir qualquer IP local (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
    const localIPPattern = /^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.).+:(5173|5174)$/;
    
    if (allowedOrigins.includes(origin) || localIPPattern.test(origin)) {
      callback(null, true);
    } else {
      console.log('❌ CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir ficheiros estáticos (uploads de imagens)
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Disponibilizar io para as rotas
app.set('io', io);

// Rotas
const cardapioRoutes = require('./routes/cardapio');
const pedidosRoutes = require('./routes/pedidos');
const painelRoutes = require('./routes/painel');
const authRoutes = require('./routes/auth');
const smsRoutes = require('./routes/sms');
const healthRoutes = require('./routes/health');
const superadminRoutes = require('./routes/superadmin');
const categoriasRoutes = require('./routes/categorias');
const marketingRoutes = require('./routes/marketing');
const uploadRoutes = require('./routes/upload');

app.use('/api/cardapio', cardapioRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/painel', painelRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/upload', uploadRoutes);

// Rota de health check simples (compatibilidade)
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Rota raiz
app.get('/', (req, res) => {
  res.json({ 
    message: '🍔 Lanchonete Digital API',
    version: '1.0.0',
    endpoints: {
      cardapio: '/api/cardapio',
      pedidos: '/api/pedidos',
      painel: '/api/painel',
      auth: '/api/auth/login',
      sms: '/api/sms'
    }
  });
});

// Socket.io - Conexões em tempo real
io.on('connection', (socket) => {
  console.log('✅ Cliente conectado:', socket.id);
  
  // Entrar na sala do painel da lanchonete (Tenant)
  socket.on('entrar-painel', (lanchoneteId) => {
    if (lanchoneteId) {
      socket.join(`tenant_${lanchoneteId}`);
      console.log(`📊 Cliente entrou no painel do Tenant ${lanchoneteId}`);
    }
  });
  
  // Entrar na sala de um pedido específico
  socket.on('entrar-pedido', (ticketNum) => {
    if (ticketNum) {
      socket.join(ticketNum);
      console.log(`🎫 Cliente entrou na sala do pedido: ${ticketNum}`);
    }
  });
  
  socket.on('disconnect', () => {
    console.log('❌ Cliente desconectado:', socket.id);
  });
});

// Middleware de erro global
app.use((err, req, res, next) => {
  console.error('❌ Erro:', err);
  res.status(err.status || 500).json({
    erro: err.message || 'Erro interno do servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 - Rota não encontrada
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('🚀 Servidor rodando na porta', PORT);
  console.log('🌐 URL:', process.env.BASE_URL || `http://localhost:${PORT}`);
  console.log('📡 Socket.io pronto para conexões em tempo real');
  console.log('✅ Ambiente:', process.env.NODE_ENV || 'development');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️  SIGTERM recebido, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

module.exports = { app, io };
