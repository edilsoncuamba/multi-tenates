const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { produtosCache, getOrSet } = require('../config/cache');
const { autenticar, requireTenant, verificarSubscricao } = require('../middleware/auth');

/**
 * GET /api/cardapio/loja/:slug
 * Lista todos os produtos disponíveis de uma lanchonete específica
 * Público - sem autenticação
 * 💾 Cache: 10 minutos
 */
router.get('/loja/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const cacheKey = `cardapio:loja:${slug}`;
    
    // Verificar se o parâmetro é um ID numérico ou um slug de texto
    const isNumeric = /^\d+$/.test(slug);
    
    // Encontrar lanchonete primeiro (por ID ou por slug)
    const lanchonete = await prisma.lanchonete.findFirst({
      where: isNumeric 
        ? { id: parseInt(slug, 10) } 
        : { slug },
      include: {
        subscricoes: {
          orderBy: { dataFim: 'desc' },
          take: 1
        }
      }
    });
    
    if (!lanchonete || !lanchonete.activa) {
      return res.status(404).json({ erro: 'Lanchonete não encontrada ou inactiva' });
    }

    const sub = lanchonete.subscricoes[0];
    if (!sub || sub.status !== 'activa') {
      return res.status(402).json({ erro: 'A loja encontra-se temporariamente indisponível' });
    }
    
    const resultado = await getOrSet(produtosCache, cacheKey, async () => {
      const produtos = await prisma.produto.findMany({
        where: {
          lanchoneteId: lanchonete.id,
          disponivel: true
        },
        orderBy: [
          { categoria: { ordem: 'asc' } },
          { ordem: 'asc' },
          { nome: 'asc' }
        ],
        select: {
          id: true,
          nome: true,
          descricao: true,
          preco: true,
          emoji: true,
          imagemUrl: true,
          recomendacoes: true,
          estoque: true,
          categoriaId: true,
          categoria: {
            select: { id: true, nome: true, ordem: true }
          }
        }
      });
      
      // Agrupar por categoria
      const porCategoria = produtos.reduce((acc, produto) => {
        const catName = produto.categoria ? produto.categoria.nome : 'Outros';
        if (!acc[catName]) acc[catName] = [];
        acc[catName].push(produto);
        return acc;
      }, {});
      
      return {
        lanchonete: {
          id: lanchonete.id,
          nome: lanchonete.nome,
          slug: lanchonete.slug,
          logoUrl: lanchonete.logoUrl,
          corPrimaria: lanchonete.corPrimaria,
          bannerUrl: lanchonete.bannerUrl,
          bannerActivo: lanchonete.bannerActivo
        },
        produtos,
        porCategoria,
        total: produtos.length
      };
    });
    
    res.json(resultado);
    
  } catch (erro) {
    console.error('Erro ao buscar cardápio:', erro);
    res.status(500).json({ erro: 'Erro ao carregar cardápio' });
  }
});

/**
 * GET /api/cardapio/admin
 * Lista TODOS os produtos (incluindo os indisponíveis) do Tenant logado
 * Requer autenticação
 */
router.get('/admin', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const produtos = await prisma.produto.findMany({
      where: { lanchoneteId: req.tenantId },
      orderBy: [
        { categoria: { ordem: 'asc' } },
        { ordem: 'asc' },
        { nome: 'asc' }
      ],
      include: {
        categoria: true
      }
    });
    
    // Agrupar por categoria
    const porCategoria = produtos.reduce((acc, produto) => {
      const catName = produto.categoria ? produto.categoria.nome : 'Outros';
      if (!acc[catName]) acc[catName] = [];
      acc[catName].push(produto);
      return acc;
    }, {});
    
    res.json({
      produtos,
      porCategoria,
      total: produtos.length
    });
    
  } catch (erro) {
    console.error('Erro ao buscar cardápio completo admin:', erro);
    res.status(500).json({ erro: 'Erro ao carregar cardápio' });
  }
});

/**
 * GET /api/cardapio/:id
 * Busca produto específico
 * 💾 Cache: 10 minutos
 */
router.get('/:id', async (req, res) => {
  try {
    const produtoId = parseInt(req.params.id);
    const cacheKey = `produto:${produtoId}`;
    
    const produto = await getOrSet(produtosCache, cacheKey, async () => {
      return await prisma.produto.findUnique({
        where: { id: produtoId }
      });
    });
    
    if (!produto) {
      return res.status(404).json({ erro: 'Produto não encontrado' });
    }
    
    res.json(produto);
    
  } catch (erro) {
    console.error('Erro ao buscar produto:', erro);
    res.status(500).json({ erro: 'Erro ao buscar produto' });
  }
});

/**
 * POST /api/cardapio
 * Adiciona um novo produto ao Tenant
 * Requer autenticação
 */
router.post('/', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const { nome, descricao, preco, categoriaId, emoji, imagemUrl, recomendacoes, disponivel, ordem, estoque } = req.body;
    
    if (!nome || preco === undefined || !categoriaId) {
      return res.status(400).json({ erro: 'Nome, preço e categoria são obrigatórios' });
    }
    
    // Verificar se a categoria pertence ao Tenant
    const cat = await prisma.categoria.findFirst({
      where: { id: parseInt(categoriaId), lanchoneteId: req.tenantId }
    });
    
    if (!cat) {
      return res.status(400).json({ erro: 'Categoria inválida' });
    }
    
    const produto = await prisma.produto.create({
      data: {
        lanchoneteId: req.tenantId,
        nome,
        descricao,
        preco: parseFloat(preco),
        categoriaId: cat.id,
        emoji,
        imagemUrl,
        recomendacoes,
        estoque: estoque === '' || estoque === null || estoque === undefined ? null : parseInt(estoque),
        disponivel: disponivel !== undefined ? disponivel : true,
        ordem: parseInt(ordem) || 0
      }
    });
    
    // Limpar todos os caches possíveis de lanchonetes (simplificado)
    produtosCache.flushAll();
    
    res.status(201).json(produto);
  } catch (erro) {
    console.error('Erro ao criar produto:', erro);
    res.status(500).json({ erro: 'Erro ao criar produto' });
  }
});

/**
 * PUT /api/cardapio/:id
 * Edita um produto (garante que pertence ao Tenant)
 * Requer autenticação
 */
router.put('/:id', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { nome, descricao, preco, categoriaId, emoji, imagemUrl, recomendacoes, disponivel, ordem, estoque } = req.body;
    
    // Verificar se pertence ao tenant
    const existente = await prisma.produto.findFirst({
      where: { id, lanchoneteId: req.tenantId }
    });
    if (!existente) return res.status(404).json({ erro: 'Produto não encontrado' });

    // Validar categoria se estiver a ser alterada
    if (categoriaId !== undefined) {
      const cat = await prisma.categoria.findFirst({
        where: { id: parseInt(categoriaId), lanchoneteId: req.tenantId }
      });
      if (!cat) return res.status(400).json({ erro: 'Categoria inválida' });
    }

    const produto = await prisma.produto.update({
      where: { id },
      data: {
        ...(nome !== undefined && { nome }),
        ...(descricao !== undefined && { descricao }),
        ...(preco !== undefined && { preco: parseFloat(preco) }),
        ...(categoriaId !== undefined && { categoriaId: parseInt(categoriaId) }),
        ...(emoji !== undefined && { emoji }),
        ...(imagemUrl !== undefined && { imagemUrl }),
        ...(recomendacoes !== undefined && { recomendacoes }),
        ...(estoque !== undefined && { estoque: estoque === '' || estoque === null ? null : parseInt(estoque) }),
        ...(disponivel !== undefined && { disponivel }),
        ...(ordem !== undefined && { ordem: parseInt(ordem) })
      }
    });
    
    produtosCache.flushAll();
    
    res.json(produto);
  } catch (erro) {
    console.error('Erro ao editar produto:', erro);
    res.status(500).json({ erro: 'Erro ao editar produto' });
  }
});

/**
 * DELETE /api/cardapio/:id
 * Remove um produto logicamente (garante que pertence ao Tenant)
 * Requer autenticação
 */
router.delete('/:id', autenticar, requireTenant, verificarSubscricao, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    // Verificar se pertence ao tenant
    const existente = await prisma.produto.findFirst({
      where: { id, lanchoneteId: req.tenantId }
    });
    if (!existente) return res.status(404).json({ erro: 'Produto não encontrado' });

    await prisma.produto.update({
      where: { id },
      data: { disponivel: false }
    });
    
    produtosCache.flushAll();
    
    res.json({ sucesso: true, mensagem: 'Produto removido do cardápio' });
  } catch (erro) {
    console.error('Erro ao remover produto:', erro);
    res.status(500).json({ erro: 'Erro ao remover produto' });
  }
});

module.exports = router;
