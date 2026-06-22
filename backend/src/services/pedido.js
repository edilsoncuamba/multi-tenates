const prisma = require('../config/database');
const { produtosCache } = require('../config/cache');
const { gerarTicketNum, calcularTotal, mascaraTelefone } = require('../utils/helpers');
const { 
  notificarPedidoRecebido, 
  notificarPedidoEmPreparo, 
  notificarPedidoPronto,
  notificarPedidoCancelado 
} = require('./sms');

/**
 * Cria um novo pedido
 */
async function criarPedido(dados) {
  const { lanchoneteId, mesaNumero, itens, formaPagamento, smsOptIn, telefoneSms, observacoes, cupomCodigo, tipoPedido = 'MESA', enderecoEntrega, taxaEntrega = 0 } = dados;
  
  if (!lanchoneteId) throw new Error('lanchoneteId é obrigatório');
  
  // Buscar mesa apenas se for tipo MESA
  let mesa = null;
  let mesaManual = null;

  if (tipoPedido === 'MESA') {
    // Se o frontend envia dados.mesaId = 999 (virtual), a mesaNumero pode ser uma string manual
    if (dados.mesaId === 999 || isNaN(parseInt(mesaNumero))) {
      mesaManual = mesaNumero; // Armazena a string ("Mesa 5")
      
      mesa = await prisma.mesa.findUnique({
        where: { 
          lanchoneteId_numero: { lanchoneteId: parseInt(lanchoneteId), numero: 999 }
        }
      });
      
      // Criar mesa virtual 999 se não existir para este tenant
      if (!mesa) {
        mesa = await prisma.mesa.create({
          data: {
            lanchoneteId: parseInt(lanchoneteId),
            numero: 999,
            qrToken: `virtual-${lanchoneteId}-${Date.now()}`,
            activa: true
          }
        });
      }
    } else {
      // É um número de mesa real vindo do QR
      mesa = await prisma.mesa.findUnique({
        where: { 
          lanchoneteId_numero: {
            lanchoneteId: parseInt(lanchoneteId),
            numero: parseInt(mesaNumero)
          }
        }
      });
    }
    
    if (!mesa || !mesa.activa) {
      throw new Error('Mesa inválida ou inactiva');
    }
  }
  
  // Buscar todos os produtos de uma vez (fim do N+1)
  const idsProdutos = itens.map(i => i.produtoId);
  const produtos = await prisma.produto.findMany({
    where: {
      id: { in: idsProdutos },
      disponivel: true
    }
  });

  const mapaProdutos = produtos.reduce((map, p) => {
    map[p.id] = p;
    return map;
  }, {});

  let totalMt = 0;
  const itensValidados = [];

  for (const item of itens) {
    const produto = mapaProdutos[item.produtoId];
    if (!produto) {
      throw new Error(`Produto ${item.produtoId} não disponível ou não encontrado`);
    }

    // Validação de stock inteligente
    if (produto.estoque !== null) {
      if (produto.estoque < item.quantidade) {
        throw new Error(`Stock insuficiente para o produto "${produto.nome}". Disponível: ${produto.estoque}`);
      }
    }

    const subtotal = produto.preco * item.quantidade;
    totalMt += subtotal;

    itensValidados.push({
      produtoId: produto.id,
      quantidade: item.quantidade,
      precoUnit: produto.preco,
      subtotal
    });
  }
  
  // Gerar número de ticket único usando timestamp e aleatório para evitar colisões sem precisar de loop
  const timestampStr = Date.now().toString(36).substring(4).toUpperCase();
  const randomStr = Math.random().toString(36).substring(2, 5).toUpperCase();
  const ticketNum = `P-${timestampStr}-${randomStr}`;
  
  // Validar Cupom se enviado
  let cupomAplicado = null;
  let valorDesconto = 0;
  
  if (cupomCodigo) {
    const cupom = await prisma.cupom.findFirst({
      where: {
        codigo: cupomCodigo.toUpperCase(),
        lanchoneteId: parseInt(lanchoneteId),
        activo: true
      }
    });
    
    if (cupom && (!cupom.validoAte || new Date(cupom.validoAte) >= new Date())) {
      cupomAplicado = cupom;
      if (cupom.descontoPercent) {
        valorDesconto = (totalMt * Number(cupom.descontoPercent)) / 100;
      } else if (cupom.descontoFixo) {
        valorDesconto = Number(cupom.descontoFixo);
      }
      
      if (valorDesconto > totalMt) valorDesconto = totalMt;
    }
  }

  const totalFinal = totalMt - valorDesconto + Number(taxaEntrega);
  
  // Criar pedido com itens
  const pedido = await prisma.pedido.create({
    data: {
      lanchoneteId: parseInt(lanchoneteId),
      ticketNum,
      tipoPedido,
      mesaId: mesa ? mesa.id : null,
      enderecoEntrega: tipoPedido === 'DELIVERY' ? enderecoEntrega : (mesaManual ? mesaManual : null),
      taxaEntrega: tipoPedido === 'DELIVERY' ? Number(taxaEntrega) : 0,
      formaPagamento,
      totalMt: totalFinal,
      cupomId: cupomAplicado ? cupomAplicado.id : null,
      valorDesconto,
      smsOptIn: smsOptIn || false,
      telefoneSms: smsOptIn ? telefoneSms : null,
      observacoes,
      itens: {
        create: itensValidados
      }
    },
    include: {
      itens: {
        include: {
          produto: true
        }
      },
      mesa: true
    }
  });

  // Abater Stock dos produtos vendidos
  let stockAlterado = false;
  for (const item of itensValidados) {
    const produto = mapaProdutos[item.produtoId];
    if (produto.estoque !== null) {
      await prisma.produto.update({
        where: { id: produto.id },
        data: { estoque: { decrement: item.quantidade } }
      });
      stockAlterado = true;
    }
  }

  if (stockAlterado) {
    produtosCache.flushAll(); // Invalidar cache para clientes verem o novo stock
  }
  
  console.log(`✅ Pedido criado: ${ticketNum} - Tipo: ${tipoPedido}`);
  
  // Lógica de Fidelidade (se o telemóvel for fornecido)
  if (telefoneSms) {
    const lanchonete = await prisma.lanchonete.findUnique({
      where: { id: parseInt(lanchoneteId) }
    });
    
    if (lanchonete && lanchonete.fidelidadeActiva) {
      // Procurar ou criar cliente
      let cliente = await prisma.cliente.findUnique({ where: { telefone: telefoneSms } });
      if (!cliente) {
        cliente = await prisma.cliente.create({ data: { telefone: telefoneSms } });
      }
      
      // Incrementar pontos
      await prisma.fidelidade.upsert({
        where: {
          clienteId_lanchoneteId: {
            clienteId: cliente.id,
            lanchoneteId: parseInt(lanchoneteId)
          }
        },
        update: { pontos: { increment: 1 } },
        create: {
          clienteId: cliente.id,
          lanchoneteId: parseInt(lanchoneteId),
          pontos: 1
        }
      });
      console.log(`⭐ Fidelidade: +1 ponto para ${telefoneSms}`);
    }
  }
  
  // Enviar SMS de confirmação (opcional, apenas se opt-in)
  if (pedido.smsOptIn && pedido.telefoneSms) {
    notificarPedidoRecebido(pedido).catch(erro => {
      console.error('⚠️  Erro ao enviar SMS de confirmação:', erro);
    });
  }
  
  return pedido;
}

/**
 * Busca pedidos activos (para o painel)
 */
async function buscarPedidosActivos(lanchoneteId) {
  return await prisma.pedido.findMany({
    where: {
      lanchoneteId,
      status: {
        in: ['aguardando', 'em_preparo', 'pronto']
      }
    },
    include: {
      itens: {
        include: {
          produto: true
        }
      },
      mesa: true
    },
    orderBy: {
      criadoEm: 'asc'
    }
  });
}

/**
 * Actualiza status do pedido
 */
async function actualizarStatus(pedidoId, novoStatus, lanchoneteId) {
  const statusValidos = ['aguardando', 'em_preparo', 'pronto', 'entregue', 'cancelado'];
  
  if (!statusValidos.includes(novoStatus)) {
    throw new Error('Status inválido');
  }
  
  const dados = { status: novoStatus };
  
  // Adicionar timestamps conforme o status
  if (novoStatus === 'em_preparo') {
    dados.confirmadoEm = new Date();
  } else if (novoStatus === 'pronto') {
    dados.prontoEm = new Date();
  } else if (novoStatus === 'entregue') {
    dados.entregueEm = new Date();
  }
  
  // Garante que o pedido atualizado pertence a este tenant
  const pedidoExistente = await prisma.pedido.findFirst({
    where: { id: pedidoId, lanchoneteId }
  });
  
  if (!pedidoExistente) throw new Error('Pedido não encontrado ou acesso negado');

  const pedido = await prisma.pedido.update({
    where: { id: pedidoId },
    data: dados,
    include: {
      itens: {
        include: {
          produto: true
        }
      },
      mesa: true
    }
  });
  
  console.log(`✅ Pedido ${pedido.ticketNum} actualizado para: ${novoStatus}`);
  
  // Enviar notificações SMS conforme o status
  if (pedido.smsOptIn && pedido.telefoneSms) {
    if (novoStatus === 'em_preparo') {
      notificarPedidoEmPreparo(pedido).catch(erro => {
        console.error('⚠️  Erro ao enviar SMS de preparo:', erro);
      });
    } else if (novoStatus === 'pronto') {
      notificarPedidoPronto(pedido).catch(erro => {
        console.error('⚠️  Erro ao enviar SMS de pronto:', erro);
      });
    } else if (novoStatus === 'cancelado') {
      notificarPedidoCancelado(pedido).catch(erro => {
        console.error('⚠️  Erro ao enviar SMS de cancelamento:', erro);
      });
    }
  }
  
  return pedido;
}

/**
 * Busca histórico de pedidos
 */
async function buscarHistorico(lanchoneteId, filtros = {}) {
  const { dataInicio, dataFim, status } = filtros;
  
  const where = { lanchoneteId };
  
  if (dataInicio || dataFim) {
    where.criadoEm = {};
    if (dataInicio) where.criadoEm.gte = new Date(dataInicio);
    if (dataFim) where.criadoEm.lte = new Date(dataFim);
  }
  
  if (status) {
    where.status = status;
  }
  
  return await prisma.pedido.findMany({
    where,
    include: {
      itens: {
        include: {
          produto: true
        }
      },
      mesa: true
    },
    orderBy: {
      criadoEm: 'desc'
    }
  });
}

/**
 * Gera relatório do dia
 */
async function gerarRelatorioDia(lanchoneteId, data = new Date()) {
  const inicioDia = new Date(data);
  inicioDia.setHours(0, 0, 0, 0);
  
  const fimDia = new Date(data);
  fimDia.setHours(23, 59, 59, 999);
  
  const pedidos = await prisma.pedido.findMany({
    where: {
      lanchoneteId,
      criadoEm: {
        gte: inicioDia,
        lte: fimDia
      }
    },
    include: {
      itens: {
        include: {
          produto: true
        }
      }
    }
  });
  
  const totalPedidos = pedidos.length;
  const pedidosEntregues = pedidos.filter(p => p.status === 'entregue').length;
  const pedidosCancelados = pedidos.filter(p => p.status === 'cancelado').length;
  
  const facturacao = pedidos
    .filter(p => p.status === 'entregue' || p.status === 'pronto')
    .reduce((total, p) => total + Number(p.totalMt), 0);
  
  const ticketMedio = pedidosEntregues > 0 ? facturacao / pedidosEntregues : 0;
  
  // Agrupar por forma de pagamento
  const porFormaPagamento = pedidos
    .filter(p => p.status === 'entregue' || p.status === 'pronto')
    .reduce((acc, p) => {
      const forma = p.formaPagamento || 'não especificado';
      acc[forma] = (acc[forma] || 0) + Number(p.totalMt);
      return acc;
    }, {});

  // Calcular Horas de Pico
  const horasPicoObj = {};
  for (let i = 0; i < 24; i++) {
    horasPicoObj[i] = 0;
  }
  
  const produtosVendidos = {};

  pedidos.forEach(p => {
    // Horas de pico (todos os pedidos que não foram cancelados)
    if (p.status !== 'cancelado') {
      const hora = new Date(p.criadoEm).getHours();
      horasPicoObj[hora]++;
      
      // Top Produtos
      p.itens.forEach(item => {
        const prodId = item.produto.id;
        if (!produtosVendidos[prodId]) {
          produtosVendidos[prodId] = {
            id: prodId,
            nome: item.produto.nome,
            quantidade: 0,
            receita: 0
          };
        }
        produtosVendidos[prodId].quantidade += item.quantidade;
        produtosVendidos[prodId].receita += Number(item.subtotal);
      });
    }
  });

  const horasPico = Object.entries(horasPicoObj).map(([hora, qtd]) => ({
    hora: `${hora.toString().padStart(2, '0')}:00`,
    pedidos: qtd
  }));

  const topProdutos = Object.values(produtosVendidos)
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 10); // Top 10

  return {
    data: data.toISOString().split('T')[0],
    totalPedidos,
    pedidosEntregues,
    pedidosCancelados,
    facturacao,
    ticketMedio,
    porFormaPagamento,
    horasPico,
    topProdutos
  };
}

/**
 * Mascara dados sensíveis do pedido antes de enviar ao cliente
 */
function mascararDadosSensiveis(pedido) {
  if (pedido.telefoneSms) {
    pedido.telefoneSms = mascaraTelefone(pedido.telefoneSms);
  }
  return pedido;
}

module.exports = {
  criarPedido,
  buscarPedidosActivos,
  actualizarStatus,
  buscarHistorico,
  gerarRelatorioDia,
  mascararDadosSensiveis
};
