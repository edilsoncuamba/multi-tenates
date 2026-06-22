const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { autenticar, requireTenant, verificarSubscricao } = require('../middleware/auth');
const { produtosCache } = require('../config/cache');

/**
 * GET /api/categorias
 * Lista todas as categorias do Tenant logado
 */
router.get('/', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const categorias = await prisma.categoria.findMany({
      where: { lanchoneteId: req.tenantId },
      orderBy: { ordem: 'asc' }
    });
    res.json(categorias);
  } catch (erro) {
    console.error('Erro ao buscar categorias:', erro);
    res.status(500).json({ erro: 'Erro ao listar categorias' });
  }
});

/**
 * POST /api/categorias
 * Cria uma nova categoria
 */
router.post('/', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const { nome, descricao, ordem, activa } = req.body;
    
    if (!nome) {
      return res.status(400).json({ erro: 'O nome da categoria é obrigatório' });
    }
    
    const categoria = await prisma.categoria.create({
      data: {
        lanchoneteId: req.tenantId,
        nome,
        descricao,
        ordem: parseInt(ordem) || 0,
        activa: activa !== undefined ? activa : true
      }
    });
    
    produtosCache.flushAll(); // Limpa cache do cardápio pois pode afetar agrupamento
    
    res.status(201).json(categoria);
  } catch (erro) {
    console.error('Erro ao criar categoria:', erro);
    res.status(500).json({ erro: 'Erro ao criar categoria' });
  }
});

/**
 * PUT /api/categorias/:id
 * Edita uma categoria
 */
router.put('/:id', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { nome, descricao, ordem, activa } = req.body;
    
    const existente = await prisma.categoria.findFirst({
      where: { id, lanchoneteId: req.tenantId }
    });
    if (!existente) return res.status(404).json({ erro: 'Categoria não encontrada' });

    const categoria = await prisma.categoria.update({
      where: { id },
      data: {
        ...(nome !== undefined && { nome }),
        ...(descricao !== undefined && { descricao }),
        ...(ordem !== undefined && { ordem: parseInt(ordem) }),
        ...(activa !== undefined && { activa })
      }
    });
    
    produtosCache.flushAll();
    
    res.json(categoria);
  } catch (erro) {
    console.error('Erro ao editar categoria:', erro);
    res.status(500).json({ erro: 'Erro ao editar categoria' });
  }
});

/**
 * DELETE /api/categorias/:id
 * Remove uma categoria (se não tiver produtos)
 */
router.delete('/:id', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    const existente = await prisma.categoria.findFirst({
      where: { id, lanchoneteId: req.tenantId },
      include: {
        _count: { select: { produtos: true } }
      }
    });
    
    if (!existente) return res.status(404).json({ erro: 'Categoria não encontrada' });
    
    if (existente._count.produtos > 0) {
      return res.status(400).json({ erro: 'Não é possível remover categoria com produtos associados. Mova os produtos primeiro.' });
    }

    await prisma.categoria.delete({ where: { id } });
    produtosCache.flushAll();
    
    res.json({ sucesso: true, mensagem: 'Categoria removida' });
  } catch (erro) {
    console.error('Erro ao remover categoria:', erro);
    res.status(500).json({ erro: 'Erro ao remover categoria' });
  }
});

module.exports = router;
