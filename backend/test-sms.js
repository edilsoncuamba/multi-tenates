/**
 * 🧪 SCRIPT DE TESTE - Integração MozeSMS
 * 
 * Execute: node test-sms.js
 */

require('dotenv').config();
const { 
  enviarSms, 
  consultarSaldo, 
  formatarTelefone,
  SMS_CONFIGURADO 
} = require('./src/services/sms');

console.log('🧪 TESTE DE INTEGRAÇÃO MOZESMS\n');
console.log('='.repeat(50));

async function testarIntegracao() {
  
  // 1. Verificar configuração
  console.log('\n1️⃣ Verificando configuração...');
  console.log('   SMS Configurado:', SMS_CONFIGURADO ? '✅ SIM' : '❌ NÃO');
  console.log('   API Key:', process.env.MOZESMS_API_KEY ? '✅ Definida' : '❌ Não definida');
  console.log('   API Secret:', process.env.MOZESMS_API_SECRET ? '✅ Definida' : '❌ Não definida');
  console.log('   Sender ID:', process.env.MOZESMS_SENDER_ID || 'LanchFatima');
  
  // 2. Testar formatação de telefone
  console.log('\n2️⃣ Testando formatação de telefone...');
  const testes = [
    '841234567',
    '258841234567',
    '+258841234567',
    '84 123 4567'
  ];
  
  testes.forEach(tel => {
    const formatado = formatarTelefone(tel);
    console.log(`   ${tel} → ${formatado}`);
  });
  
  // 3. Consultar saldo
  console.log('\n3️⃣ Consultando saldo...');
  const saldo = await consultarSaldo();
  
  if (saldo.sucesso) {
    console.log('   ✅ Saldo consultado com sucesso:');
    console.log('   💰 Saldo:', saldo.saldo.balance, saldo.saldo.currency);
    console.log('   📱 SMS disponíveis:', saldo.saldo.sms_credits);
    console.log('   💵 Preço por SMS:', saldo.saldo.unit_price_mzn, 'MZN');
  } else {
    console.log('   ⚠️  Erro ao consultar saldo:', saldo.erro);
  }
  
  // 4. Testar envio de SMS (MOCK ou REAL)
  console.log('\n4️⃣ Testando envio de SMS...');
  console.log('   ⚠️  ATENÇÃO: Este teste enviará um SMS real se configurado!');
  console.log('   Para testar sem enviar, remova as credenciais do .env\n');
  
  // Descomente a linha abaixo para testar envio real
  // IMPORTANTE: Substitua pelo seu número de telefone
  /*
  const resultado = await enviarSms(
    '841234567', // ⚠️ SUBSTITUA PELO SEU NÚMERO
    'Teste de integracao MozeSMS - Lanchonete da Fatima'
  );
  
  if (resultado.sucesso) {
    console.log('   ✅ SMS enviado com sucesso!');
    if (resultado.mock) {
      console.log('   🔧 MODO MOCK - SMS não foi enviado de verdade');
    } else {
      console.log('   📱 Message ID:', resultado.messageId);
      console.log('   💰 Custo:', resultado.custo, 'MZN');
      console.log('   📊 Segmentos:', resultado.segmentos);
    }
  } else {
    console.log('   ❌ Erro ao enviar SMS:', resultado.erro);
  }
  */
  
  console.log('   ℹ️  Descomente o código acima para testar envio real');
  
  // 5. Testar mensagens de pedido
  console.log('\n5️⃣ Testando mensagens de pedido...');
  
  const mensagens = {
    recebido: 'Lanchonete da Fatima: Pedido #123 recebido! Estamos a preparar. Avisamos quando estiver pronto.',
    preparo: 'Lanchonete da Fatima: Seu pedido #123 esta sendo preparado. Em breve estara pronto!',
    pronto: 'Lanchonete da Fatima: O seu pedido #123 esta PRONTO! Venha buscar na caixa. Obrigada!',
    cancelado: 'Lanchonete da Fatima: Pedido #123 foi cancelado. Entre em contacto para mais informacoes.'
  };
  
  Object.entries(mensagens).forEach(([tipo, msg]) => {
    const comprimento = msg.length;
    const segmentos = comprimento <= 160 ? 1 : Math.ceil(comprimento / 153);
    const codificacao = /[ãõâêôÃÕÂÊÔ]/.test(msg) ? 'Unicode (70 chars)' : 'GSM-7 (160 chars)';
    
    console.log(`\n   ${tipo.toUpperCase()}:`);
    console.log(`   Mensagem: "${msg}"`);
    console.log(`   Comprimento: ${comprimento} caracteres`);
    console.log(`   Codificação: ${codificacao}`);
    console.log(`   Segmentos: ${segmentos} SMS`);
    console.log(`   Custo estimado: ${(segmentos * 1.35).toFixed(2)} MZN`);
  });
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ TESTE CONCLUÍDO\n');
}

// Executar testes
testarIntegracao().catch(erro => {
  console.error('\n❌ ERRO NO TESTE:', erro);
  process.exit(1);
});
