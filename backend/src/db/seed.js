require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { gerarQrToken } = require('../utils/helpers');

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Iniciando seed da base de dados Multi-Tenant...');
  
  try {
    // 1. Criar Super Admin Global
    console.log('👑 Criando Super Administrador...');
    const senhaSuperAdmin = await bcrypt.hash('superadmin123', 10);
    
    await prisma.usuario.upsert({
      where: { email: 'super@lanchonete.mz' },
      update: {},
      create: {
        nome: 'Super Admin Global',
        email: 'super@lanchonete.mz',
        senhaHash: senhaSuperAdmin,
        role: 'SUPERADMIN',
        activo: true
      }
    });

    // 2. Criar Primeira Lanchonete (Tenant 1)
    console.log('🏪 Criando Lanchonete Modelo...');
    const lanchonete = await prisma.lanchonete.upsert({
      where: { slug: 'lanchonete-da-fatima' },
      update: {},
      create: {
        nome: 'Lanchonete da Fátima',
        slug: 'lanchonete-da-fatima',
        corPrimaria: '#e63946',
        activa: true
      }
    });

    // 3. Criar Assinatura
    const subscricoesCount = await prisma.subscricao.count({ where: { lanchoneteId: lanchonete.id } });
    if (subscricoesCount === 0) {
      await prisma.subscricao.create({
        data: {
          lanchoneteId: lanchonete.id,
          plano: 'premium',
          status: 'activa',
        }
      });
    }

    // 4. Criar Admin da Lanchonete
    console.log('👤 Criando Admin da Lanchonete...');
    const senhaAdmin = await bcrypt.hash('admin123', 10);
    await prisma.usuario.upsert({
      where: { email: 'admin@lanchonete.mz' },
      update: {},
      create: {
        nome: 'Fátima (Dona)',
        email: 'admin@lanchonete.mz',
        senhaHash: senhaAdmin,
        role: 'ADMIN',
        lanchoneteId: lanchonete.id,
        activo: true
      }
    });

    // 5. Criar Mesas
    console.log('🪑 Criando Mesa Virtual para Fila Única...');
    const mesaCount = await prisma.mesa.count({ where: { lanchoneteId: lanchonete.id, numero: 999 } });
    if (mesaCount === 0) {
      await prisma.mesa.create({
        data: {
          lanchoneteId: lanchonete.id,
          numero: 999,
          qrToken: gerarQrToken(),
          activa: true
        }
      });
    }

    // 6. Criar categorias
    console.log('🏷️ Criando categorias...');
    const catCount = await prisma.categoria.count({ where: { lanchoneteId: lanchonete.id } });
    let catPratos, catBebidas, catSobremesas;
    
    if (catCount === 0) {
      catPratos = await prisma.categoria.create({ data: { lanchoneteId: lanchonete.id, nome: 'Pratos', ordem: 1 } });
      catBebidas = await prisma.categoria.create({ data: { lanchoneteId: lanchonete.id, nome: 'Bebidas', ordem: 2 } });
      catSobremesas = await prisma.categoria.create({ data: { lanchoneteId: lanchonete.id, nome: 'Sobremesas', ordem: 3 } });
    } else {
      catPratos = await prisma.categoria.findFirst({ where: { lanchoneteId: lanchonete.id, nome: 'Pratos' } });
      catBebidas = await prisma.categoria.findFirst({ where: { lanchoneteId: lanchonete.id, nome: 'Bebidas' } });
      catSobremesas = await prisma.categoria.findFirst({ where: { lanchoneteId: lanchonete.id, nome: 'Sobremesas' } });
    }

    // 7. Criar produtos
    console.log('🍔 Criando produtos...');
    const produtosCount = await prisma.produto.count({ where: { lanchoneteId: lanchonete.id } });
    
    if (produtosCount === 0 && catPratos) {
      const produtos = [
        { nome: 'Hambúrguer Clássico', preco: 250.00, categoriaId: catPratos.id, emoji: '🍔', lanchoneteId: lanchonete.id, ordem: 1 },
        { nome: 'Hambúrguer Duplo', preco: 350.00, categoriaId: catPratos.id, emoji: '🍔', lanchoneteId: lanchonete.id, ordem: 2 },
        { nome: 'Cachorro Quente', preco: 150.00, categoriaId: catPratos.id, emoji: '🌭', lanchoneteId: lanchonete.id, ordem: 3 },
        { nome: 'Coca-Cola 500ml', preco: 50.00, categoriaId: catBebidas.id, emoji: '🥤', lanchoneteId: lanchonete.id, ordem: 1 },
        { nome: 'Fanta Laranja 500ml', preco: 50.00, categoriaId: catBebidas.id, emoji: '🥤', lanchoneteId: lanchonete.id, ordem: 2 },
        { nome: 'Gelado Baunilha', preco: 100.00, categoriaId: catSobremesas.id, emoji: '🍦', lanchoneteId: lanchonete.id, ordem: 1 }
      ];

      await prisma.produto.createMany({
        data: produtos
      });
      console.log(`✅ ${produtos.length} produtos criados`);
    }

    console.log('\n🎉 Seed Multi-Tenant concluído com sucesso!');
    console.log('\n📋 Credenciais de acesso:');
    console.log('   👑 Super Admin: super@lanchonete.mz / superadmin123');
    console.log('   🏪 Admin Lanchonete: admin@lanchonete.mz / admin123');
    console.log(`\n🔗 Link da Loja: http://localhost:5173/lanchonete-da-fatima\n`);
    
  } catch (erro) {
    console.error('❌ Erro no seed:', erro);
    throw erro;
  } finally {
    await prisma.$disconnect();
  }
}

seed()
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  });
