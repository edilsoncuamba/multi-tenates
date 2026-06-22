const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { limiterPedidos } = require('../middleware/rateLimit');
const { autenticar, requireTenant, verificarSubscricao } = require('../middleware/auth');
const { criarPedido } = require('../services/pedido');
const { notificarPedidoRecebido } = require('../services/sms');
const { validarTelefoneMZ, normalizarTelefone, validarFormaPagamento } = require('../utils/helpers');

/**
 * POST /api/pedidos
 * Cria um novo pedido
 * Público - sem autenticação
 */
router.post('/', limiterPedidos, async (req, res) => {
  try {
    const { lanchoneteId, mesaNumero, itens, formaPagamento, smsOptIn, telefoneSms, observacoes, cupomCodigo, tipoPedido, enderecoEntrega, taxaEntrega } = req.body;
    
    // Validações
    if (!lanchoneteId || !itens || itens.length === 0) {
      return res.status(400).json({ 
        erro: 'Lanchonete e itens são obrigatórios' 
      });
    }

    if ((!tipoPedido || tipoPedido === 'MESA') && !mesaNumero) {
      return res.status(400).json({ 
        erro: 'Número da mesa é obrigatório para pedidos no local' 
      });
    }

    if (tipoPedido === 'DELIVERY' && !enderecoEntrega) {
      return res.status(400).json({ 
        erro: 'Endereço de entrega é obrigatório para pedidos delivery' 
      });
    }
    
    if (!formaPagamento || !validarFormaPagamento(formaPagamento)) {
      return res.status(400).json({ 
        erro: 'Forma de pagamento inválida. Use: mpesa, emola ou dinheiro' 
      });
    }
    
    // Validar telefone se SMS opt-in
    if (smsOptIn) {
      if (!telefoneSms) {
        return res.status(400).json({ 
          erro: 'Número de telefone obrigatório para receber SMS' 
        });
      }
      
      if (!validarTelefoneMZ(telefoneSms)) {
        return res.status(400).json({ 
          erro: 'Número de telefone inválido. Use formato: +258XXXXXXXXX ou 8XXXXXXXX' 
        });
      }
    }
    
    // Normalizar telefone
    const telefoneNormalizado = smsOptIn ? normalizarTelefone(telefoneSms) : null;
    
    // VERIFICAÇÃO DE PLANO E LIMITES
    const lanchonete = await prisma.lanchonete.findUnique({
      where: { id: parseInt(lanchoneteId) },
      include: {
        subscricoes: { orderBy: { dataInicio: 'desc' }, take: 1 }
      }
    });

    if (!lanchonete || !lanchonete.activa) {
      return res.status(403).json({ erro: 'Lanchonete indisponível.' });
    }

    const sub = lanchonete.subscricoes[0];
    if (!sub || sub.status !== 'activa') {
      return res.status(402).json({ erro: 'Acesso bloqueado. Lanchonete com subscrição inativa.' });
    }

    // Se o plano for básico, verificar limite (ex: 500 pedidos/mês)
    if (sub.plano === 'basico') {
      const dataInicioMes = new Date();
      dataInicioMes.setDate(1);
      dataInicioMes.setHours(0, 0, 0, 0);

      const totalPedidosMes = await prisma.pedido.count({
        where: {
          lanchoneteId: parseInt(lanchoneteId),
          criadoEm: { gte: dataInicioMes }
        }
      });

      if (totalPedidosMes >= 500) {
        return res.status(403).json({ 
          erro: 'A lanchonete atingiu o limite mensal de pedidos do seu plano.' 
        });
      }
    }
    // Criar pedido
    const pedido = await criarPedido({
      lanchoneteId,
      mesaNumero,
      itens,
      formaPagamento,
      smsOptIn: smsOptIn || false,
      telefoneSms: telefoneNormalizado,
      observacoes,
      cupomCodigo,
      tipoPedido,
      enderecoEntrega,
      taxaEntrega
    });
    
    // Notificar painel do tenant em tempo real via Socket.io
    const io = req.app.get('io');
    io.to(`tenant_${lanchoneteId}`).emit('novo-pedido', pedido);
    
    // Enviar SMS de confirmação (opcional, em background)
    if (smsOptIn && telefoneNormalizado) {
      notificarPedidoRecebido(pedido).catch(erro => {
        console.error('Erro ao enviar SMS de confirmação em background:', erro);
      });
    }
    
    res.status(201).json({
      sucesso: true,
      pedido: {
        id: pedido.id,
        ticketNum: pedido.ticketNum,
        totalMt: pedido.totalMt,
        status: pedido.status,
        mesaNumero: pedido.mesa ? pedido.mesa.numero : null,
        tipoPedido: pedido.tipoPedido
      },
      mensagem: `Pedido ${pedido.ticketNum} criado com sucesso!`
    });
    
  } catch (erro) {
    console.error('Erro ao criar pedido:', erro);
    res.status(500).json({ 
      erro: erro.message || 'Erro ao criar pedido' 
    });
  }
});

/**
 * GET /api/pedidos/:ticketNum
 * Busca pedido pelo número do ticket
 * Público - para o cliente acompanhar
 */
router.get('/:ticketNum', async (req, res) => {
  try {
    const pedido = await prisma.pedido.findUnique({
      where: { ticketNum: req.params.ticketNum },
      include: {
        itens: {
          include: {
            produto: true
          }
        },
        mesa: true
      }
    });
    
    if (!pedido) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }
    
    // Calcular posição na fila
    let posicaoFila = 0;
    if (pedido.status === 'aguardando' || pedido.status === 'em_preparo') {
      posicaoFila = await prisma.pedido.count({
        where: {
          status: { in: ['aguardando', 'em_preparo'] },
          criadoEm: { lt: pedido.criadoEm }
        }
      });
    }

    // Não expor dados sensíveis
    const pedidoPublico = {
      ticketNum: pedido.ticketNum,
      status: pedido.status,
      totalMt: pedido.totalMt,
      mesaNumero: pedido.mesa ? pedido.mesa.numero : null,
      tipoPedido: pedido.tipoPedido,
      criadoEm: pedido.criadoEm,
      posicaoFila: pedido.status === 'pronto' || pedido.status === 'entregue' ? 0 : posicaoFila,
      tempoEstimado: pedido.status === 'pronto' || pedido.status === 'entregue' ? 0 : (posicaoFila + 1) * 5,
      itens: pedido.itens.map(item => ({
        produto: item.produto.nome,
        quantidade: item.quantidade,
        subtotal: item.subtotal
      })),
      enderecoEntrega: pedido.enderecoEntrega,
      avaliacaoEstrelas: pedido.avaliacaoEstrelas,
      avaliacaoComentario: pedido.avaliacaoComentario
    };
    
    res.json(pedidoPublico);
    
  } catch (erro) {
    console.error('Erro ao buscar pedido:', erro);
    res.status(500).json({ erro: 'Erro ao buscar pedido' });
  }
});

/**
 * POST /api/pedidos/:ticketNum/avaliar
 * Adiciona uma avaliação a um pedido entregue
 */
router.post('/:ticketNum/avaliar', async (req, res) => {
  try {
    const { estrelas, comentario } = req.body;
    
    if (!estrelas || estrelas < 1 || estrelas > 5) {
      return res.status(400).json({ erro: 'As estrelas devem ser um valor entre 1 e 5.' });
    }

    const pedido = await prisma.pedido.findUnique({
      where: { ticketNum: req.params.ticketNum }
    });

    if (!pedido) {
      return res.status(404).json({ erro: 'Pedido não encontrado.' });
    }

    if (pedido.status !== 'entregue') {
      return res.status(400).json({ erro: 'Apenas pedidos entregues podem ser avaliados.' });
    }

    if (pedido.avaliacaoEstrelas) {
      return res.status(400).json({ erro: 'Este pedido já foi avaliado.' });
    }

    const pedidoAtualizado = await prisma.pedido.update({
      where: { ticketNum: req.params.ticketNum },
      data: {
        avaliacaoEstrelas: estrelas,
        avaliacaoComentario: comentario || null
      }
    });

    res.json({
      sucesso: true,
      mensagem: 'Avaliação submetida com sucesso!',
      pedido: pedidoAtualizado
    });
    
  } catch (erro) {
    console.error('Erro ao avaliar pedido:', erro);
    res.status(500).json({ erro: 'Erro ao avaliar pedido.' });
  }
});

module.exports = router;
