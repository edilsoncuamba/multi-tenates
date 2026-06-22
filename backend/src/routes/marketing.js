const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { autenticar } = require('../middleware/auth');

// ============================================
// ROTAS PÚBLICAS (Cliente)
// ============================================

// Validar um cupom de desconto
router.post('/cupom/validar', async (req, res) => {
  try {
    const { codigo, lanchoneteId } = req.body;
    
    if (!codigo || !lanchoneteId) {
      return res.status(400).json({ erro: 'Código e Lanchonete são obrigatórios' });
    }

    const cupom = await prisma.cupom.findFirst({
      where: {
        codigo: codigo.toUpperCase(),
        lanchoneteId: Number(lanchoneteId),
        activo: true
      }
    });

    if (!cupom) {
      return res.status(404).json({ erro: 'Cupom inválido ou não encontrado' });
    }

    if (cupom.validoAte && new Date(cupom.validoAte) < new Date()) {
      return res.status(400).json({ erro: 'Este cupom já expirou' });
    }

    res.json({ cupom });
  } catch (error) {
    console.error('Erro ao validar cupom:', error);
    res.status(500).json({ erro: 'Erro interno ao validar cupom' });
  }
});

// Ver pontos de fidelidade pelo telemóvel
router.get('/fidelidade/:lanchoneteId/:telefone', async (req, res) => {
  try {
    const { lanchoneteId, telefone } = req.params;

    const cliente = await prisma.cliente.findUnique({
      where: { telefone }
    });

    if (!cliente) {
      return res.json({ pontos: 0 });
    }

    const fidelidade = await prisma.fidelidade.findUnique({
      where: {
        clienteId_lanchoneteId: {
          clienteId: cliente.id,
          lanchoneteId: Number(lanchoneteId)
        }
      }
    });

    res.json({ pontos: fidelidade ? fidelidade.pontos : 0 });
  } catch (error) {
    console.error('Erro ao buscar fidelidade:', error);
    res.status(500).json({ erro: 'Erro interno' });
  }
});


// ============================================
// ROTAS PRIVADAS (Painel / Dono)
// ============================================

// Listar cupons da lanchonete
router.get('/cupons', autenticar, async (req, res) => {
  try {
    const cupons = await prisma.cupom.findMany({
      where: { lanchoneteId: req.usuario.lanchoneteId },
      orderBy: { criadoEm: 'desc' }
    });
    res.json(cupons);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar cupons' });
  }
});

// Criar cupom
router.post('/cupons', autenticar, async (req, res) => {
  try {
    const { codigo, descontoPercent, descontoFixo, validoAte } = req.body;
    
    // Verificar se já existe
    const existe = await prisma.cupom.findFirst({
      where: { 
        codigo: codigo.toUpperCase(),
        lanchoneteId: req.usuario.lanchoneteId 
      }
    });

    if (existe) {
      return res.status(400).json({ erro: 'Já existe um cupom com este código' });
    }

    const cupom = await prisma.cupom.create({
      data: {
        codigo: codigo.toUpperCase(),
        descontoPercent: descontoPercent ? Number(descontoPercent) : null,
        descontoFixo: descontoFixo ? Number(descontoFixo) : null,
        validoAte: validoAte ? new Date(validoAte) : null,
        lanchoneteId: req.usuario.lanchoneteId
      }
    });

    res.status(201).json(cupom);
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: 'Erro ao criar cupom' });
  }
});

// Desativar / Ativar cupom
router.put('/cupons/:id/toggle', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    
    const cupom = await prisma.cupom.findFirst({
      where: { id: Number(id), lanchoneteId: req.usuario.lanchoneteId }
    });

    if (!cupom) return res.status(404).json({ erro: 'Cupom não encontrado' });

    const atualizado = await prisma.cupom.update({
      where: { id: Number(id) },
      data: { activo: !cupom.activo }
    });

    res.json(atualizado);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao alterar cupom' });
  }
});

// Obter configurações de marketing (Banner e Fidelidade)
router.get('/configuracoes', autenticar, async (req, res) => {
  try {
    const config = await prisma.lanchonete.findUnique({
      where: { id: req.usuario.lanchoneteId },
      select: {
        bannerUrl: true,
        bannerActivo: true,
        fidelidadeActiva: true,
        fidelidadePontosMeta: true,
        fidelidadePremio: true
      }
    });
    res.json(config);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar configurações' });
  }
});

// Salvar configurações de marketing
router.put('/configuracoes', autenticar, async (req, res) => {
  try {
    const { bannerUrl, bannerActivo, fidelidadeActiva, fidelidadePontosMeta, fidelidadePremio } = req.body;
    
    const atualizado = await prisma.lanchonete.update({
      where: { id: req.usuario.lanchoneteId },
      data: {
        bannerUrl,
        bannerActivo,
        fidelidadeActiva,
        fidelidadePontosMeta: Number(fidelidadePontosMeta),
        fidelidadePremio
      }
    });

    res.json(atualizado);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao salvar configurações' });
  }
});

module.exports = router;
