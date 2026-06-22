# 📱 GUIA: Solicitar Autorização Sender ID - MozeSMS

## 📋 Informações Necessárias

### Dados da Empresa
- **Nome da Empresa:** Lanchonete Fátima
- **Sender ID Desejado:** LanchFatima (máx. 11 caracteres)
- **Tipo de Negócio:** Restaurante/Lanchonete
- **Propósito:** Notificações de pedidos aos clientes

### Documentos Necessários
- ✅ NUIT da empresa
- ✅ Alvará de funcionamento
- ✅ Documento de identificação do responsável
- ✅ Comprovante de endereço da empresa

---

## 📞 OPÇÃO 1: Contacto Direto MozeSMS

### Por Email
```
Para: support@mozesms.co.mz
Assunto: Solicitação de Autorização Sender ID - LanchFatima

Prezados,

Solicito a autorização do Sender ID "LanchFatima" para a minha conta MozeSMS.

Dados da Conta:
- API Key: [SEU_API_KEY]
- Email cadastrado: [SEU_EMAIL]

Dados da Empresa:
- Nome: Lanchonete Fátima
- NUIT: [NUIT_DA_EMPRESA]
- Sector: Restauração
- Propósito: Notificações de status de pedidos aos clientes

Anexo os documentos necessários para análise.

Atenciosamente,
[SEU_NOME]
[SEU_CONTACTO]
```

### Por WhatsApp
```
Número: +258 84 303 0330 (verificar site oficial)

Mensagem:
Olá! Gostaria de solicitar autorização do Sender ID "LanchFatima" 
para minha conta MozeSMS. Tenho uma lanchonete e preciso enviar 
notificações de pedidos aos clientes. Como proceder?
```

### Por Telefone
```
Número: +258 21 XXX XXX (verificar site oficial)
Horário: Segunda a Sexta, 8h-17h
```

---

## 🌐 OPÇÃO 2: Portal MozeSMS

### Passo a Passo

1. **Acessar Portal**
   - URL: https://portal.mozesms.co.mz/
   - Login com suas credenciais

2. **Navegar para Sender IDs**
   - Menu: Configurações > Sender IDs
   - Ou: Conta > Meus Sender IDs

3. **Solicitar Novo Sender ID**
   - Botão: "Solicitar Novo Sender ID"
   - Preencher formulário:
     - Sender ID: LanchFatima
     - Tipo: Alfanumérico
     - Categoria: Notificações
     - Descrição: Notificações de pedidos da Lanchonete Fátima

4. **Upload de Documentos**
   - Anexar documentos solicitados
   - Aguardar aprovação (2-5 dias úteis)

---

## ⏱️ TEMPO DE APROVAÇÃO

- **Análise Inicial:** 24-48 horas
- **Aprovação Completa:** 2-5 dias úteis
- **Casos Urgentes:** Solicitar prioridade via suporte

---

## 💰 CUSTOS

### Sender ID Personalizado
- **Taxa de Registro:** Verificar com MozeSMS (pode ser gratuito ou ter taxa única)
- **Mensalidade:** Geralmente não há custo adicional
- **Por SMS:** Mesmo valor (0.50 MT por SMS)

### Sender ID Padrão (MOZESMS)
- **Gratuito:** Sem custos adicionais
- **Limitação:** Menos profissional

---

## 📝 TEMPLATE DE JUSTIFICATIVA

```
JUSTIFICATIVA PARA SENDER ID "LanchFatima"

1. IDENTIFICAÇÃO DA MARCA
   - Clientes reconhecem imediatamente a origem da mensagem
   - Aumenta confiança e taxa de leitura
   - Reforça identidade da marca

2. PROPÓSITO DAS MENSAGENS
   - Confirmação de pedidos
   - Notificação quando pedido está pronto
   - Avisos importantes sobre o serviço

3. VOLUME ESTIMADO
   - 50-200 SMS por dia
   - Horário: 10h-22h
   - Apenas para clientes que optaram por receber

4. CONFORMIDADE
   - Opt-in obrigatório no momento do pedido
   - Opção de opt-out disponível
   - Mensagens apenas transacionais (não marketing)

5. BENEFÍCIOS PARA CLIENTES
   - Reduz tempo de espera
   - Melhora experiência do cliente
   - Evita ligações telefônicas
```

---

## ✅ CHECKLIST PRÉ-SOLICITAÇÃO

Antes de solicitar, verificar:

- [ ] Conta MozeSMS ativa e com créditos
- [ ] API Key funcionando corretamente
- [ ] Documentos da empresa digitalizados
- [ ] Sender ID escolhido (máx. 11 caracteres, sem espaços)
- [ ] Propósito claro e legítimo
- [ ] Sistema de opt-in implementado

---

## 🔄 ENQUANTO AGUARDA APROVAÇÃO

### Usar Sender ID Padrão
```env
# backend/.env
MOZESMS_SENDER_ID=MOZESMS
```

### Testar Sistema
```bash
# Testar envio com sender padrão
node backend/test-sms.js
```

### Preparar Mensagens
```javascript
// Otimizar templates de SMS
const templates = {
  pedidoPronto: (ticket, mesa) => 
    `Seu pedido ${ticket} esta pronto! Mesa ${mesa}. Lanchonete Fatima`,
  
  pedidoConfirmado: (ticket, tempo) => 
    `Pedido ${ticket} confirmado! Tempo estimado: ${tempo}min. Obrigado!`
};
```

---

## 📊 APÓS APROVAÇÃO

### 1. Atualizar Configuração
```env
# backend/.env
MOZESMS_SENDER_ID=LanchFatima
```

### 2. Reiniciar Servidor
```bash
cd backend
npm run dev
```

### 3. Testar Envio
```bash
node backend/test-sms.js
```

### 4. Verificar Logs
```
✅ MozeSMS configurado - Sender ID: LanchFatima
📤 Enviando SMS para +258...
✅ SMS enviado com sucesso!
```

---

## ❌ TROUBLESHOOTING

### Erro: "Sender ID not authorized"
**Solução:** Aguardar aprovação ou usar "MOZESMS"

### Erro: "Invalid Sender ID format"
**Causa:** Sender ID com caracteres inválidos
**Solução:** Usar apenas letras e números (sem espaços, acentos ou símbolos)

### Erro: "Sender ID already in use"
**Causa:** Outro cliente já usa este Sender ID
**Solução:** Escolher nome alternativo (ex: LanchFatima2, FatimaLanch)

---

## 📞 CONTACTOS MOZESMS

### Suporte Técnico
- **Email:** support@mozesms.co.mz
- **WhatsApp:** +258 84 303 0330
- **Website:** https://www.mozesms.co.mz/

### Horário de Atendimento
- **Segunda a Sexta:** 8h00 - 17h00
- **Sábado:** 8h00 - 12h00
- **Domingo:** Fechado

### Emergências
- Para problemas críticos, mencionar "URGENTE" no assunto do email

---

## 📚 RECURSOS ADICIONAIS

### Documentação MozeSMS
- API Docs: https://docs.mozesms.com/
- FAQ: https://www.mozesms.co.mz/faq
- Preços: https://www.mozesms.co.mz/pricing

### Alternativas de Sender ID
Se "LanchFatima" não for aprovado:
- LanchFatima (11 chars) ✅
- FatimaLanch (11 chars) ✅
- Fatima (6 chars) ✅
- LanchFat (8 chars) ✅

---

## 🎯 DICAS PARA APROVAÇÃO RÁPIDA

1. **Documentação Completa:** Enviar todos os documentos de uma vez
2. **Justificativa Clara:** Explicar propósito comercial legítimo
3. **Conformidade:** Mencionar sistema de opt-in/opt-out
4. **Profissionalismo:** Email formal e bem estruturado
5. **Follow-up:** Acompanhar status após 48h

---

**Última Atualização:** 26 de Maio de 2026  
**Status:** ⏳ Aguardando aprovação MozeSMS
