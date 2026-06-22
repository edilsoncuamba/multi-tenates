const jwt = require('jsonwebtoken');
const prisma = require('../config/database');

/**
 * Middleware de autenticação JWT
 * Verifica se o token é válido e adiciona os dados do usuário ao req
 */
function autenticar(req, res, next) {
  try {
    // Obter token do header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ erro: 'Token não fornecido' });
    }
    
    // Formato esperado: "Bearer TOKEN"
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ erro: 'Formato de token inválido' });
    }
    
    const token = parts[1];
    
    // Verificar token
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ erro: 'Token inválido ou expirado' });
      }
      
      // Adicionar dados do usuário ao request
      req.usuario = decoded;
      next();
    });
    
  } catch (erro) {
    console.error('Erro na autenticação:', erro);
    return res.status(500).json({ erro: 'Erro ao verificar autenticação' });
  }
}

/**
 * Middleware para verificar role específica
 */
function verificarRole(...rolesPermitidas) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ erro: 'Não autenticado' });
    }
    
    if (!rolesPermitidas.includes(req.usuario.role)) {
      return res.status(403).json({ erro: 'Sem permissão para esta acção' });
    }
    
    next();
  };
}

/**
 * Middleware para exigir nível Super Admin
 */
function requireSuperAdmin(req, res, next) {
  if (!req.usuario) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }
  if (req.usuario.role !== 'SUPERADMIN') {
    return res.status(403).json({ erro: 'Acesso restrito ao Super Administrador' });
  }
  next();
}

/**
 * Middleware para exigir Tenant (Lanchonete)
 */
function requireTenant(req, res, next) {
  if (!req.usuario) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }
  if (!req.usuario.lanchoneteId && req.usuario.role !== 'SUPERADMIN') {
    return res.status(403).json({ erro: 'Acesso negado. Usuário não pertence a nenhuma Lanchonete.' });
  }
  
  // Se for SuperAdmin e quiser atuar em nome de uma lanchonete, pode enviar o lanchoneteId no header ou body.
  // Caso contrário, usamos o lanchoneteId do próprio utilizador (para Admins e Operadores normais).
  if (req.usuario.lanchoneteId) {
    req.tenantId = req.usuario.lanchoneteId;
  } else if (req.headers['x-tenant-id']) {
    req.tenantId = parseInt(req.headers['x-tenant-id'], 10);
  }
  
  next();
}

/**
 * Middleware para verificar status de Subscrição do Tenant
 */
async function verificarSubscricao(req, res, next) {
  if (!req.tenantId) {
    return res.status(400).json({ erro: 'Tenant ID não definido no request' });
  }
  
  try {
    const lanchonete = await prisma.lanchonete.findUnique({
      where: { id: req.tenantId },
      include: {
        subscricoes: {
          orderBy: { dataFim: 'desc' },
          take: 1
        }
      }
    });

    if (!lanchonete || !lanchonete.activa) {
      return res.status(403).json({ erro: 'Lanchonete inativa ou não encontrada' });
    }

    const sub = lanchonete.subscricoes[0];
    if (!sub || sub.status !== 'activa') {
      return res.status(402).json({ 
        erro: 'Acesso bloqueado. A subscrição desta Lanchonete expirou ou está inativa.',
        codigo: 'SUBSCRICAO_EXPIRADA'
      });
    }

    // Passar a subscrição para o req caso alguma rota precise
    req.subscricao = sub;
    next();
  } catch (error) {
    console.error('Erro ao verificar subscrição:', error);
    res.status(500).json({ erro: 'Erro interno ao validar subscrição' });
  }
}

module.exports = { autenticar, verificarRole, requireSuperAdmin, requireTenant, verificarSubscricao };
