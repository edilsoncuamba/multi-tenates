const express = require('express');
const router = express.Router();
const { 
  enviarSms, 
  consultarSaldo, 
  consultarEstadoSms,
  SMS_CONFIGURADO 
} = require('../services/sms');
const { autenticar } = require('../middleware/auth');

// ========================================
// 🔐 TODAS AS ROTAS REQUEREM AUTENTICAÇÃO
// ========================================
router.use(autenticar);

/**
 * GET /api/sms/status
 * Verifica se o serviço SMS está configurado
 */
router.get('/status', (req, res) => {
  res.json({
    configurado: SMS_CONFIGURADO,
    servico: 'MozeSMS',
    mensagem: SMS_CONFIGURADO 
      ? 'Serviço SMS ativo e configurado' 
      : 'Serviço SMS não configurado (modo MOCK)'
  });
});

/**
 * GET /api/sms/saldo
 * Consulta saldo da conta MozeSMS
 */
router.get('/saldo', async (req, res) => {
  try {
    const resultado = await consultarSaldo();
    
    if (!resultado.sucesso) {
      return res.status(400).json({
        erro: resultado.erro
      });
    }
    
    res.json({
      sucesso: true,
      saldo: resultado.saldo
    });
    
  } catch (erro) {
    console.error('Erro ao consultar saldo:', erro);
    res.status(500).json({
      erro: 'Erro ao consultar saldo SMS'
    });
  }
});

/**
 * POST /api/sms/enviar
 * Envia SMS manual (para testes ou notificações especiais)
 */
router.post('/enviar', async (req, res) => {
  try {
    const { telefone, mensagem } = req.body;
    
    if (!telefone || !mensagem) {
      return res.status(400).json({
        erro: 'Telefone e mensagem são obrigatórios'
      });
    }
    
    const resultado = await enviarSms(telefone, mensagem);
    
    if (!resultado.sucesso) {
      return res.status(400).json({
        erro: resultado.erro
      });
    }
    
    res.json({
      sucesso: true,
      mensagem: 'SMS enviado com sucesso',
      dados: resultado
    });
    
  } catch (erro) {
    console.error('Erro ao enviar SMS:', erro);
    res.status(500).json({
      erro: 'Erro ao enviar SMS'
    });
  }
});

/**
 * GET /api/sms/estado/:messageId
 * Consulta estado de entrega de um SMS
 */
router.get('/estado/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    
    const resultado = await consultarEstadoSms(messageId);
    
    if (!resultado.sucesso) {
      return res.status(400).json({
        erro: resultado.erro
      });
    }
    
    res.json({
      sucesso: true,
      estado: resultado.estado
    });
    
  } catch (erro) {
    console.error('Erro ao consultar estado SMS:', erro);
    res.status(500).json({
      erro: 'Erro ao consultar estado do SMS'
    });
  }
});

/**
 * GET /api/sms/historico
 * Lista histórico de SMS enviados (últimos 100)
 */
router.get('/historico', async (req, res) => {
  try {
    const prisma = require('../config/database');
    
    const logs = await prisma.logSms.findMany({
      take: 100,
      orderBy: {
        enviadoEm: 'desc'
      },
      select: {
        id: true,
        pedidoId: true,
        telefone: true,
        mensagem: true,
        status: true,
        messageId: true,
        custo: true,
        segmentos: true,
        enviadoEm: true
      }
    });
    
    res.json({
      sucesso: true,
      total: logs.length,
      logs
    });
    
  } catch (erro) {
    console.error('Erro ao buscar histórico SMS:', erro);
    res.status(500).json({
      erro: 'Erro ao buscar histórico de SMS'
    });
  }
});

module.exports = router;
