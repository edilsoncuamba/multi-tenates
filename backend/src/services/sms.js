const prisma = require('../config/database');

// ========================================
// 🚀 SERVIÇO DE SMS - MozeSMS API
// ========================================

const MOZESMS_CONFIG = {
  apiKey: process.env.MOZESMS_API_KEY,
  apiSecret: process.env.MOZESMS_API_SECRET,
  senderId: process.env.MOZESMS_SENDER_ID || 'LanchFatima',
  baseUrl: process.env.MOZESMS_BASE_URL || 'https://api.mozesms.com'
};

// Verificar se credenciais estão configuradas
const SMS_CONFIGURADO = !!(MOZESMS_CONFIG.apiKey && MOZESMS_CONFIG.apiSecret);

if (SMS_CONFIGURADO) {
  console.log('✅ MozeSMS configurado - Sender ID:', MOZESMS_CONFIG.senderId);
} else {
  console.log('⚠️  MozeSMS NÃO configurado - usando modo MOCK');
}

/**
 * Formata número de telefone para formato internacional
 * @param {string} telefone - Número no formato local ou internacional
 * @returns {string} Número formatado (+258XXXXXXXXX)
 */
function formatarTelefone(telefone) {
  // Remove espaços, hífens e parênteses
  let numero = telefone.replace(/[\s\-\(\)]/g, '');
  
  // Se começar com 258, adiciona +
  if (numero.startsWith('258')) {
    return '+' + numero;
  }
  
  // Se começar com +258, retorna como está
  if (numero.startsWith('+258')) {
    return numero;
  }
  
  // Se começar com 8 (formato local), adiciona +258
  if (numero.startsWith('8') && numero.length === 9) {
    return '+258' + numero;
  }
  
  // Caso contrário, assume que precisa de +258
  return '+258' + numero;
}

/**
 * Envia SMS usando MozeSMS API
 * @param {string} telefone - Número no formato +258XXXXXXXXX
 * @param {string} mensagem - Texto da mensagem
 * @param {number} pedidoId - ID do pedido (opcional, para log)
 * @returns {Promise<Object>} Resultado do envio
 */
async function enviarSms(telefone, mensagem, pedidoId = null) {
  try {
    const telefoneFormatado = formatarTelefone(telefone);
    console.log(`📤 Enviando SMS para ${telefoneFormatado}...`);
    
    // Modo MOCK se não configurado
    if (!SMS_CONFIGURADO) {
      console.log('🔧 MODO MOCK - SMS não enviado (configure MOZESMS_API_KEY)');
      console.log(`   Para: ${telefoneFormatado}`);
      console.log(`   Mensagem: ${mensagem}`);
      
      await registarLogSms({
        pedidoId,
        telefone: telefoneFormatado,
        mensagem,
        status: 'mock',
        resposta: JSON.stringify({ modo: 'mock', motivo: 'credenciais não configuradas' })
      });
      
      return {
        sucesso: true,
        mock: true,
        mensagem: 'SMS em modo MOCK (não enviado)'
      };
    }
    
    // Enviar SMS via MozeSMS API
    const response = await fetch(`${MOZESMS_CONFIG.baseUrl}/sms/send`, {
      method: 'POST',
      headers: {
        'X-API-Key': MOZESMS_CONFIG.apiKey,
        'X-API-Secret': MOZESMS_CONFIG.apiSecret,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phone: telefoneFormatado,
        message: mensagem,
        sender_id: MOZESMS_CONFIG.senderId
      })
    });
    
    const resultado = await response.json();
    
    if (!response.ok) {
      throw new Error(resultado.error || `HTTP ${response.status}`);
    }
    
    console.log('✅ SMS enviado com sucesso:', resultado);
    
    // Registar log na base de dados
    await registarLogSms({
      pedidoId,
      telefone: telefoneFormatado,
      mensagem,
      status: 'enviado',
      resposta: JSON.stringify(resultado),
      messageId: resultado.data?.id,
      custo: resultado.data?.cost,
      segmentos: resultado.data?.parts
    });
    
    return {
      sucesso: true,
      resultado,
      messageId: resultado.data?.id,
      custo: resultado.data?.cost,
      segmentos: resultado.data?.parts
    };
    
  } catch (erro) {
    console.error('❌ Erro ao enviar SMS:', erro.message);
    
    // Registar erro no log
    await registarLogSms({
      pedidoId,
      telefone,
      mensagem,
      status: 'falhou',
      resposta: JSON.stringify({ erro: erro.message })
    });
    
    return {
      sucesso: false,
      erro: erro.message
    };
  }
}

/**
 * Envia SMS em massa (até 1000 destinatários)
 * @param {Array} mensagens - Array de {phone, message}
 * @returns {Promise<Object>} Resultado do envio em massa
 */
async function enviarSmsBulk(mensagens) {
  try {
    if (!SMS_CONFIGURADO) {
      console.log('🔧 MODO MOCK - SMS bulk não enviado');
      return {
        sucesso: true,
        mock: true,
        total: mensagens.length
      };
    }
    
    // Formatar telefones
    const mensagensFormatadas = mensagens.map(m => ({
      phone: formatarTelefone(m.phone),
      message: m.message
    }));
    
    const response = await fetch(`${MOZESMS_CONFIG.baseUrl}/sms/bulk`, {
      method: 'POST',
      headers: {
        'X-API-Key': MOZESMS_CONFIG.apiKey,
        'X-API-Secret': MOZESMS_CONFIG.apiSecret,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        sender_id: MOZESMS_CONFIG.senderId,
        messages: mensagensFormatadas
      })
    });
    
    const resultado = await response.json();
    
    if (!response.ok) {
      throw new Error(resultado.error || `HTTP ${response.status}`);
    }
    
    console.log('✅ SMS bulk enviado:', resultado);
    
    return {
      sucesso: true,
      resultado
    };
    
  } catch (erro) {
    console.error('❌ Erro ao enviar SMS bulk:', erro.message);
    return {
      sucesso: false,
      erro: erro.message
    };
  }
}

/**
 * Consulta estado de entrega de um SMS
 * @param {string} messageId - ID da mensagem retornado no envio
 * @returns {Promise<Object>} Estado da mensagem
 */
async function consultarEstadoSms(messageId) {
  try {
    if (!SMS_CONFIGURADO) {
      return { sucesso: false, erro: 'SMS não configurado' };
    }
    
    const response = await fetch(`${MOZESMS_CONFIG.baseUrl}/sms/status/${messageId}`, {
      method: 'GET',
      headers: {
        'X-API-Key': MOZESMS_CONFIG.apiKey,
        'X-API-Secret': MOZESMS_CONFIG.apiSecret
      }
    });
    
    const resultado = await response.json();
    
    if (!response.ok) {
      throw new Error(resultado.error || `HTTP ${response.status}`);
    }
    
    return {
      sucesso: true,
      estado: resultado.data
    };
    
  } catch (erro) {
    console.error('❌ Erro ao consultar estado SMS:', erro.message);
    return {
      sucesso: false,
      erro: erro.message
    };
  }
}

/**
 * Consulta saldo da conta MozeSMS
 * @returns {Promise<Object>} Saldo e informações da conta
 */
async function consultarSaldo() {
  try {
    if (!SMS_CONFIGURADO) {
      return { sucesso: false, erro: 'SMS não configurado' };
    }
    
    const response = await fetch(`${MOZESMS_CONFIG.baseUrl}/account/balance`, {
      method: 'GET',
      headers: {
        'X-API-Key': MOZESMS_CONFIG.apiKey,
        'X-API-Secret': MOZESMS_CONFIG.apiSecret
      }
    });
    
    const resultado = await response.json();
    
    if (!response.ok) {
      throw new Error(resultado.error || `HTTP ${response.status}`);
    }
    
    console.log('💰 Saldo MozeSMS:', resultado.data);
    
    return {
      sucesso: true,
      saldo: resultado.data
    };
    
  } catch (erro) {
    console.error('❌ Erro ao consultar saldo:', erro.message);
    return {
      sucesso: false,
      erro: erro.message
    };
  }
}

/**
 * Registra log de SMS na base de dados
 */
async function registarLogSms(dados) {
  try {
    await prisma.logSms.create({
      data: {
        pedidoId: dados.pedidoId,
        telefone: dados.telefone,
        mensagem: dados.mensagem,
        status: dados.status,
        resposta: dados.resposta,
        messageId: dados.messageId || null,
        custo: dados.custo || null,
        segmentos: dados.segmentos || null
      }
    });
  } catch (erro) {
    console.error('❌ Erro ao registar log SMS:', erro.message);
  }
}

// ========================================
// 📱 NOTIFICAÇÕES DE PEDIDOS
// ========================================

/**
 * Envia SMS de notificação de pedido pronto
 */
async function notificarPedidoPronto(pedido) {
  if (!pedido.smsOptIn || !pedido.telefoneSms) {
    console.log('⚠️  SMS não enviado: cliente não fez opt-in');
    return { sucesso: false, motivo: 'opt-in desactivado' };
  }
  
  if (pedido.smsEnviado) {
    console.log('⚠️  SMS já foi enviado anteriormente');
    return { sucesso: false, motivo: 'já enviado' };
  }
  
  const mensagem = `Lanchonete da Fatima: O seu pedido #${pedido.ticketNum} esta PRONTO! Venha buscar na caixa. Obrigada!`;
  
  const resultado = await enviarSms(
    pedido.telefoneSms,
    mensagem,
    pedido.id
  );
  
  if (resultado.sucesso) {
    // Marcar SMS como enviado
    await prisma.pedido.update({
      where: { id: pedido.id },
      data: { 
        smsEnviado: true,
        smsEnviadoEm: new Date()
      }
    });
  }
  
  return resultado;
}

/**
 * Envia SMS de confirmação de pedido recebido
 */
async function notificarPedidoRecebido(pedido) {
  if (!pedido.smsOptIn || !pedido.telefoneSms) {
    return { sucesso: false, motivo: 'opt-in desactivado' };
  }
  
  const mensagem = `Lanchonete da Fatima: Pedido #${pedido.ticketNum} recebido! Estamos a preparar. Avisamos quando estiver pronto.`;
  
  return await enviarSms(
    pedido.telefoneSms,
    mensagem,
    pedido.id
  );
}

/**
 * Envia SMS de pedido em preparo
 */
async function notificarPedidoEmPreparo(pedido) {
  if (!pedido.smsOptIn || !pedido.telefoneSms) {
    return { sucesso: false, motivo: 'opt-in desactivado' };
  }
  
  const mensagem = `Lanchonete da Fatima: Seu pedido #${pedido.ticketNum} esta sendo preparado. Em breve estara pronto!`;
  
  return await enviarSms(
    pedido.telefoneSms,
    mensagem,
    pedido.id
  );
}

/**
 * Envia SMS de pedido cancelado
 */
async function notificarPedidoCancelado(pedido, motivo = '') {
  if (!pedido.smsOptIn || !pedido.telefoneSms) {
    return { sucesso: false, motivo: 'opt-in desactivado' };
  }
  
  let mensagem = `Lanchonete da Fatima: Pedido #${pedido.ticketNum} foi cancelado.`;
  if (motivo) {
    mensagem += ` Motivo: ${motivo}`;
  }
  mensagem += ' Entre em contacto para mais informacoes.';
  
  return await enviarSms(
    pedido.telefoneSms,
    mensagem,
    pedido.id
  );
}

module.exports = {
  // Funções básicas
  enviarSms,
  enviarSmsBulk,
  consultarEstadoSms,
  consultarSaldo,
  formatarTelefone,
  
  // Notificações de pedidos
  notificarPedidoPronto,
  notificarPedidoRecebido,
  notificarPedidoEmPreparo,
  notificarPedidoCancelado,
  
  // Configuração
  SMS_CONFIGURADO
};
