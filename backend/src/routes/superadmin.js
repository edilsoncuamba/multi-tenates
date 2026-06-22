const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { autenticar, requireSuperAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

/**
 * GET /api/superadmin/dashboard
 * Estatísticas globais do SaaS
 */
router.get('/dashboard', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const [totalLanchonetes, lanchonetesAtivas, totalPedidos, totalUsuarios] = await Promise.all([
      prisma.lanchonete.count(),
      prisma.lanchonete.count({ where: { activa: true } }),
      prisma.pedido.count(),
      prisma.usuario.count()
    ]);
    
    // Contar subscrições ativas
    const subscricoesAtivas = await prisma.subscricao.count({
      where: { status: 'activa' }
    });

    // Top 5 Lanchonetes por volume de pedidos
    const topLanchonetes = await prisma.lanchonete.findMany({
      include: {
        _count: { select: { pedidos: true } }
      },
      orderBy: {
        pedidos: { _count: 'desc' }
      },
      take: 5
    });

    // Distribuicao de Planos
    const subscricoesPorPlano = await prisma.subscricao.groupBy({
      by: ['plano'],
      _count: { plano: true },
      where: { status: 'activa' }
    });

    const distribuicaoPlanos = subscricoesPorPlano.map(item => ({
      name: item.plano,
      value: item._count.plano
    }));

    res.json({
      totais: {
        totalLanchonetes,
        lanchonetesAtivas,
        totalPedidos,
        totalUsuarios,
        subscricoesAtivas
      },
      topLanchonetes: topLanchonetes.map(l => ({
        id: l.id,
        nome: l.nome,
        slug: l.slug,
        pedidosCount: l._count.pedidos
      })),
      distribuicaoPlanos
    });
  } catch (erro) {
    console.error('Erro no dashboard superadmin:', erro);
    res.status(500).json({ erro: 'Erro ao carregar dashboard' });
  }
});

/**
 * GET /api/superadmin/lanchonetes
 * Lista todas as lanchonetes da plataforma
 */
router.get('/lanchonetes', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const lanchonetes = await prisma.lanchonete.findMany({
      include: {
        _count: {
          select: { pedidos: true, usuarios: true }
        },
        subscricoes: {
          orderBy: { dataInicio: 'desc' },
          take: 1
        }
      },
      orderBy: { criadoEm: 'desc' }
    });
    
    res.json({ lanchonetes });
  } catch (erro) {
    console.error('Erro ao listar lanchonetes:', erro);
    res.status(500).json({ erro: 'Erro ao listar lanchonetes' });
  }
});

/**
 * POST /api/superadmin/lanchonetes
 * Cria uma nova lanchonete (Tenant) e o seu primeiro Admin
 */
router.post('/lanchonetes', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const { nome, slug, adminNome, adminEmail, adminSenha, plano } = req.body;
    
    if (!nome || !slug || !adminEmail || !adminSenha) {
      return res.status(400).json({ erro: 'Dados insuficientes para criar lanchonete' });
    }
    
    const slugExiste = await prisma.lanchonete.findUnique({ where: { slug } });
    if (slugExiste) {
      return res.status(400).json({ erro: 'Este URL (slug) já está em uso' });
    }
    
    const emailExiste = await prisma.usuario.findUnique({ where: { email: adminEmail } });
    if (emailExiste) {
      return res.status(400).json({ erro: 'Este email já está registado' });
    }
    
    const senhaHash = await bcrypt.hash(adminSenha, 10);
    
    // Usar transação para garantir que cria Lanchonete, Admin e Subscrição juntos
    const lanchonete = await prisma.$transaction(async (tx) => {
      const novaLanch = await tx.lanchonete.create({
        data: { nome, slug, activa: true }
      });
      
      await tx.usuario.create({
        data: {
          nome: adminNome || 'Admin',
          email: adminEmail,
          senhaHash,
          role: 'ADMIN',
          lanchoneteId: novaLanch.id
        }
      });
      
      await tx.subscricao.create({
        data: {
          lanchoneteId: novaLanch.id,
          plano: plano || 'basico',
          status: 'activa'
        }
      });
      
      return novaLanch;
    });
    
    res.status(201).json({
      sucesso: true,
      lanchonete,
      mensagem: 'Lanchonete criada com sucesso'
    });
    
  } catch (erro) {
    console.error('Erro ao criar lanchonete:', erro);
    res.status(500).json({ erro: 'Erro interno ao criar lanchonete' });
  }
});

/**
 * PUT /api/superadmin/lanchonetes/:id/subscricao
 * Atualiza o status/plano da subscrição ativa de uma lanchonete
 */
router.put('/lanchonetes/:id/subscricao', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const lanchoneteId = parseInt(req.params.id);
    const { status, plano } = req.body;
    
    // Busca a subscrição mais recente
    const subscricao = await prisma.subscricao.findFirst({
      where: { lanchoneteId },
      orderBy: { dataInicio: 'desc' }
    });
    
    if (!subscricao) {
      return res.status(404).json({ erro: 'Subscrição não encontrada para esta lanchonete' });
    }
    
    const subAtualizada = await prisma.subscricao.update({
      where: { id: subscricao.id },
      data: {
        ...(status && { status }),
        ...(plano && { plano })
      }
    });
    
    // Se a subscrição foi suspensa ou expirada, garantir que remove tokens/sockets?
    // Pode-se implementar logoff forçado depois.
    
    res.json({
      sucesso: true,
      subscricao: subAtualizada,
      mensagem: 'Subscrição atualizada com sucesso'
    });
    
  } catch (erro) {
    console.error('Erro ao atualizar subscrição:', erro);
    res.status(500).json({ erro: 'Erro interno ao atualizar subscrição' });
  }
});

/**
 * GET /api/superadmin/usuarios
 * Lista global de todos os utilizadores (SaaS)
 */
router.get('/usuarios', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const usuarios = await prisma.usuario.findMany({
      include: {
        lanchonete: { select: { nome: true, slug: true } }
      },
      orderBy: { criadoEm: 'desc' }
    });
    
    // Esconder hashes e organizar
    const safeUsers = usuarios.map(u => {
      const { senhaHash, ...safe } = u;
      return safe;
    });

    res.json({ usuarios: safeUsers });
  } catch (erro) {
    console.error('Erro ao buscar utilizadores:', erro);
    res.status(500).json({ erro: 'Erro ao listar utilizadores' });
  }
});

/**
 * PUT /api/superadmin/usuarios/:id/status
 * Activar/Desactivar um utilizador global
 */
router.put('/usuarios/:id/status', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const { activo } = req.body;
    const usuario = await prisma.usuario.update({
      where: { id: parseInt(req.params.id) },
      data: { activo }
    });
    
    res.json({ sucesso: true, usuario: { id: usuario.id, activo: usuario.activo } });
  } catch (erro) {
    console.error('Erro ao atualizar utilizador:', erro);
    res.status(500).json({ erro: 'Erro interno' });
  }
});

/**
 * GET /api/superadmin/financeiro
 * Retorna dados financeiros das subscrições SaaS
 */
router.get('/financeiro', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const subscricoes = await prisma.subscricao.findMany({
      include: {
        lanchonete: { select: { nome: true } }
      },
      orderBy: { dataInicio: 'desc' }
    });

    let mrr = 0;
    const historico = [];

    // Calcular MRR e simular faturação
    subscricoes.forEach(sub => {
      if (sub.status === 'activa') {
        const valor = sub.plano === 'premium' ? 2500 : 1000;
        mrr += valor;
        
        historico.push({
          id: `F-${sub.id}-${Date.now()}`,
          lanchonete: sub.lanchonete?.nome || `Tenant ${sub.lanchoneteId}`,
          plano: sub.plano,
          valor,
          data: sub.dataInicio,
          status: 'Pago'
        });
      }
    });

    res.json({ mrr, subscricoes, historico });
  } catch (erro) {
    console.error('Erro ao buscar financeiro:', erro);
    res.status(500).json({ erro: 'Erro ao carregar dados financeiros' });
  }
});

/**
 * GET /api/superadmin/sistema
 * Métricas de saúde do servidor
 */
router.get('/sistema', autenticar, requireSuperAdmin, async (req, res) => {
  try {
    const os = require('os');
    const io = req.app.get('io');
    
    const socketsConnected = io ? io.engine.clientsCount : 0;
    
    // Tentar teste rápido na DB
    let dbStatus = 'ok';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch(e) {
      dbStatus = 'error';
    }

    const metricas = {
      uptime: process.uptime(),
      dbStatus,
      socketsConnected,
      memoria: {
        total: os.totalmem(),
        livre: os.freemem(),
        usoProcesso: process.memoryUsage().heapUsed
      },
      cpu: os.cpus()[0].model,
      nodeVersion: process.version
    };

    res.json(metricas);
  } catch (erro) {
    console.error('Erro ao buscar métricas de sistema:', erro);
    res.status(500).json({ erro: 'Erro ao carregar métricas' });
  }
});

module.exports = router;
