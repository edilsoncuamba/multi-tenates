const express = require('express');
const router = express.Router();
const { autenticar, requireTenant, verificarSubscricao } = require('../middleware/auth');
const { limiterSms } = require('../middleware/rateLimit');
const prisma = require('../config/database');
const { 
  buscarPedidosActivos, 
  actualizarStatus, 
  buscarHistorico,
  gerarRelatorioDia,
  mascararDadosSensiveis 
} = require('../services/pedido');
const { notificarPedidoPronto, enviarSms } = require('../services/sms');

/**
 * GET /api/painel/dashboard
 * Estatísticas do Tenant logado
 */
router.get('/dashboard', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    // Totais de hoje
    const pedidosHoje = await prisma.pedido.findMany({
      where: {
        lanchoneteId: req.tenantId,
        criadoEm: { gte: hoje }
      },
      include: {
        itens: { include: { produto: true } }
      }
    });

    let receitaHoje = 0;
    let concluidoHoje = 0;
    let pendentesHoje = 0;

    const produtosVendidos = {};

    pedidosHoje.forEach(p => {
      if (p.status === 'entregue' || p.status === 'pronto') {
        concluidoHoje++;
        receitaHoje += Number(p.totalMt);
      } else if (p.status !== 'cancelado') {
        pendentesHoje++;
      }

      // Se não for cancelado, conta os produtos
      if (p.status !== 'cancelado') {
        p.itens.forEach(item => {
          const prodNome = item.produto.nome;
          produtosVendidos[prodNome] = (produtosVendidos[prodNome] || 0) + item.quantidade;
        });
      }
    });

    // Top produtos
    const topProdutos = Object.entries(produtosVendidos)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([nome, qtd]) => ({ nome, qtd }));

    // Calcular pedidos no mes atual para controlo do plano Básico
    const dataInicioMes = new Date();
    dataInicioMes.setDate(1);
    dataInicioMes.setHours(0, 0, 0, 0);

    const pedidosMes = await prisma.pedido.count({
      where: {
        lanchoneteId: req.tenantId,
        criadoEm: { gte: dataInicioMes }
      }
    });

    res.json({
      resumoHoje: {
        totalPedidos: pedidosHoje.length,
        receita: receitaHoje,
        concluidos: concluidoHoje,
        pendentes: pendentesHoje
      },
      topProdutos,
      plano: {
        tipo: req.subscricao.plano, // "basico" ou "premium"
        pedidosMes,
        limitePedidos: req.subscricao.plano === 'basico' ? 500 : null
      }
    });

  } catch (erro) {
    console.error('Erro no dashboard:', erro);
    res.status(500).json({ erro: 'Erro ao carregar dashboard' });
  }
});

/**
 * GET /api/painel/pedidos
 * Lista pedidos activos (aguardando, em preparo, pronto)
 * Requer autenticação
 */
router.get('/pedidos', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const pedidos = await buscarPedidosActivos(req.tenantId);
    
    // Mascarar dados sensíveis
    const pedidosMascarados = pedidos.map(mascararDadosSensiveis);
    
    res.json({
      pedidos: pedidosMascarados,
      total: pedidosMascarados.length
    });
    
  } catch (erro) {
    console.error('Erro ao buscar pedidos:', erro);
    res.status(500).json({ erro: 'Erro ao buscar pedidos' });
  }
});

/**
 * PATCH /api/painel/pedidos/:id
 * Actualiza status do pedido
 * Requer autenticação
 */
router.patch('/pedidos/:id', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ erro: 'Status é obrigatório' });
    }
    
    const pedido = await actualizarStatus(parseInt(req.params.id), status, req.tenantId);
    
    // Se mudou para "pronto", enviar SMS automaticamente
    if (status === 'pronto') {
      await notificarPedidoPronto(pedido);
    }
    
    // Notificar painel em tempo real
    const io = req.app.get('io');
    io.to(`tenant_${req.tenantId}`).emit('pedido-actualizado', pedido);
    
    // Notificar o cliente específico na sua sala
    io.to(pedido.ticketNum).emit('pedido-actualizado', {
      ticketNum: pedido.ticketNum,
      status: pedido.status,
      totalMt: pedido.totalMt,
      mesaNumero: pedido.mesa.numero
    });
    
    res.json({
      sucesso: true,
      pedido: mascararDadosSensiveis(pedido),
      mensagem: `Pedido actualizado para: ${status}`
    });
    
  } catch (erro) {
    console.error('Erro ao actualizar pedido:', erro);
    res.status(500).json({ erro: erro.message || 'Erro ao actualizar pedido' });
  }
});

/**
 * POST /api/painel/pedidos/:id/notificar
 * Envia SMS manual para o cliente
 * Requer autenticação
 */
router.post('/pedidos/:id/notificar', autenticar, requireTenant, verificarSubscricao, limiterSms, async (req, res) => {
  try {
    const prisma = require('../config/database');
    
    const pedido = await prisma.pedido.findFirst({
      where: { id: parseInt(req.params.id), lanchoneteId: req.tenantId }
    });
    
    if (!pedido) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }
    
    const resultado = await notificarPedidoPronto(pedido);
    
    if (resultado.sucesso) {
      res.json({
        sucesso: true,
        mensagem: 'SMS enviado com sucesso'
      });
    } else {
      res.status(400).json({
        sucesso: false,
        erro: resultado.motivo || 'Não foi possível enviar SMS'
      });
    }
    
  } catch (erro) {
    console.error('Erro ao enviar SMS:', erro);
    res.status(500).json({ erro: 'Erro ao enviar SMS' });
  }
});

/**
 * GET /api/painel/historico
 * Busca histórico de pedidos
 * Requer autenticação
 */
router.get('/historico', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const { dataInicio, dataFim, status } = req.query;
    
    const pedidos = await buscarHistorico(req.tenantId, {
      dataInicio,
      dataFim,
      status
    });
    
    res.json({
      pedidos: pedidos.map(mascararDadosSensiveis),
      total: pedidos.length
    });
    
  } catch (erro) {
    console.error('Erro ao buscar histórico:', erro);
    res.status(500).json({ erro: 'Erro ao buscar histórico' });
  }
});

/**
 * GET /api/painel/relatorios/dia
 * Gera relatório do dia
 * Requer autenticação
 */
router.get('/relatorios/dia', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const { data } = req.query;
    
    // Verificacao de limite de plano
    if (req.subscricao && req.subscricao.plano === 'basico') {
      return res.status(403).json({ 
        erro: 'Funcionalidade Premium: Acesso a relatórios bloqueado no plano Básico. Fale com a Administração do SaaS para fazer Upgrade.' 
      });
    }

    const dataRelatorio = data ? new Date(data) : new Date();
    
    const relatorio = await gerarRelatorioDia(req.tenantId, dataRelatorio);
    
    res.json(relatorio);
    
  } catch (erro) {
    console.error('Erro ao gerar relatório:', erro);
    res.status(500).json({ erro: 'Erro ao gerar relatório' });
  }
});

/**
 * GET /api/painel/perfil
 * Retorna dados completos da Lanchonete + Subscrição ativa + métricas
 */
router.get('/perfil', autenticar, requireTenant, async (req, res) => {
  try {
    const lanchonete = await prisma.lanchonete.findUnique({
      where: { id: req.tenantId },
      include: {
        subscricoes: {
          orderBy: { dataInicio: 'desc' },
          take: 1
        },
        _count: {
          select: { pedidos: true, usuarios: true, produtos: true }
        }
      }
    });

    if (!lanchonete) {
      return res.status(404).json({ erro: 'Lanchonete não encontrada' });
    }

    // Calcular pedidos neste mês
    const inicioMes = new Date();
    inicioMes.setDate(1);
    inicioMes.setHours(0, 0, 0, 0);

    const pedidosMes = await prisma.pedido.count({
      where: { lanchoneteId: req.tenantId, criadoEm: { gte: inicioMes } }
    });

    const sub = lanchonete.subscricoes[0] || null;
    const limitePedidos = sub?.plano === 'basico' ? 500 : null;

    res.json({
      lanchonete: {
        id: lanchonete.id,
        nome: lanchonete.nome,
        slug: lanchonete.slug,
        logoUrl: lanchonete.logoUrl,
        corPrimaria: lanchonete.corPrimaria,
        activa: lanchonete.activa,
        criadoEm: lanchonete.criadoEm,
        permiteDelivery: lanchonete.permiteDelivery,
        taxaEntregaBase: lanchonete.taxaEntregaBase,
        permiteTakeaway: lanchonete.permiteTakeaway
      },
      subscricao: sub ? {
        id: sub.id,
        plano: sub.plano,
        status: sub.status,
        dataInicio: sub.dataInicio,
        dataFim: sub.dataFim
      } : null,
      metricas: {
        totalPedidos: lanchonete._count.pedidos,
        totalUsuarios: lanchonete._count.usuarios,
        totalProdutos: lanchonete._count.produtos,
        pedidosMes,
        limitePedidos
      }
    });
  } catch (erro) {
    console.error('Erro ao buscar perfil:', erro);
    res.status(500).json({ erro: 'Erro ao carregar perfil' });
  }
});

/**
 * PATCH /api/painel/perfil
 * Atualiza dados básicos da Lanchonete (nome, logoUrl, corPrimaria)
 */
router.patch('/perfil', autenticar, requireTenant, async (req, res) => {
  try {
    const { nome, logoUrl, corPrimaria, permiteDelivery, taxaEntregaBase, permiteTakeaway } = req.body;

    const dados = {};
    if (nome !== undefined) dados.nome = nome;
    if (logoUrl !== undefined) dados.logoUrl = logoUrl;
    if (corPrimaria !== undefined) dados.corPrimaria = corPrimaria;
    if (permiteDelivery !== undefined) dados.permiteDelivery = permiteDelivery === true || permiteDelivery === 'true';
    if (taxaEntregaBase !== undefined) dados.taxaEntregaBase = Number(taxaEntregaBase);
    if (permiteTakeaway !== undefined) dados.permiteTakeaway = permiteTakeaway === true || permiteTakeaway === 'true';

    if (Object.keys(dados).length === 0) {
      return res.status(400).json({ erro: 'Nenhum dado para atualizar' });
    }

    const lanchonete = await prisma.lanchonete.update({
      where: { id: req.tenantId },
      data: dados
    });

    res.json({ sucesso: true, lanchonete });
  } catch (erro) {
    console.error('Erro ao atualizar perfil:', erro);
    res.status(500).json({ erro: 'Erro ao atualizar perfil' });
  }
});

module.exports = router;

