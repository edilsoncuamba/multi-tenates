# 🧪 Guia de Teste Completo do Sistema

## 📋 Pré-requisitos

- [x] Backend rodando: `http://localhost:3000`
- [x] Cliente rodando: `http://localhost:5173`
- [x] Painel rodando: `http://localhost:5174`
- [x] Banco de dados populado (seed executado)

## 🚀 Iniciar Sistema

### Terminal 1 - Backend
```bash
cd backend
npm run dev
```

### Terminal 2 - Cliente
```bash
cd frontend/cliente
npm install socket.io-client
npm run dev
```

### Terminal 3 - Painel
```bash
cd frontend/painel
npm run dev
```

## ✅ Teste 1: Login no Painel

1. Abra: `http://localhost:5174`
2. Faça login:
   - **Email**: `admin@lanchonete.mz`
   - **Senha**: `admin123`
3. ✅ Deve entrar na fila de pedidos

## ✅ Teste 2: Fazer Pedido (Mesa Física)

1. Abra: `http://localhost:5173`
2. Digite: `1` (número da mesa)
3. Clique em "Acessar →"
4. ✅ Deve carregar o cardápio
5. Adicione produtos ao carrinho:
   - Hambúrguer Clássico (150 MT)
   - Coca-Cola (50 MT)
6. Clique em "Ver Carrinho"
7. Preencha dados:
   - **Nome**: Seu nome
   - **Telefone**: 845551234
   - **Forma de pagamento**: M-Pesa
8. Clique em "Finalizar Pedido"
9. ✅ Deve mostrar confirmação com número do ticket

## ✅ Teste 3: Ver Pedido na Fila (Painel)

1. Volte ao painel: `http://localhost:5174`
2. ✅ Pedido deve aparecer na fila com status "Aguardando"
3. ✅ Deve mostrar:
   - Número do ticket
   - Mesa 1
   - Itens do pedido
   - Total: 200 MT

## ✅ Teste 4: Atualizar Status do Pedido

1. No painel, clique no pedido
2. Clique em "Confirmar" (muda para "Em Preparo")
3. ✅ Status deve mudar para "👨‍🍳 Em Preparo"
4. Clique em "Marcar como Pronto"
5. ✅ Status deve mudar para "✅ Pronto"
6. Clique em "Entregar"
7. ✅ Status deve mudar para "🎉 Entregue"

## ✅ Teste 5: Acompanhar Pedido (Cliente)

1. Na página de confirmação do cliente, clique em "Acompanhar Pedido"
2. ✅ Deve mostrar status atual do pedido
3. ✅ Deve mostrar timeline com progresso
4. No painel, mude o status do pedido
5. ✅ Cliente deve ver atualização em tempo real (Socket.IO)

## ✅ Teste 6: Gerar Link Único (Delivery)

1. No painel, clique em "🔗 Gerar Link"
2. Selecione: "Delivery"
3. Clique em "Gerar Link Único"
4. ✅ Deve mostrar QR code e link
5. Copie o link
6. Abra em nova aba anônima
7. ✅ Deve mostrar cardápio com badge "🛵 Delivery"
8. Faça um pedido
9. ✅ Pedido deve aparecer na fila com "Mesa: Delivery"

## ✅ Teste 7: Link Takeaway

1. Gere link tipo "Takeaway"
2. Abra o link
3. ✅ Deve mostrar badge "🥡 Takeaway"
4. Faça pedido
5. ✅ Deve aparecer na fila com "Mesa: Takeaway"

## ✅ Teste 8: Scanner QR Code (HTTPS)

**Nota**: Scanner só funciona em HTTPS ou localhost

### Localhost (Computador)
1. Abra: `http://localhost:5173`
2. Clique em "📷 Escanear QR Code"
3. ✅ Deve solicitar permissão de câmera
4. Permita acesso
5. ✅ Scanner deve iniciar

### Produção (Netlify)
1. Abra: `https://lanchonete-cliente.netlify.app`
2. Clique em "📷 Escanear QR Code"
3. ✅ Deve funcionar no celular (HTTPS)

## ✅ Teste 9: Notificações em Tempo Real

### No Painel
1. Mantenha painel aberto
2. Em outra aba, faça um pedido
3. ✅ Deve tocar som de notificação
4. ✅ Deve mostrar notificação do navegador
5. ✅ Pedido deve aparecer automaticamente na fila

### No Cliente
1. Abra página de acompanhamento
2. No painel, mude status do pedido
3. ✅ Cliente deve ver mudança instantânea
4. ✅ Se status = "Pronto", deve mostrar notificação

## ✅ Teste 10: Histórico de Pedidos

1. No painel, clique em "📚 Histórico"
2. ✅ Deve mostrar todos os pedidos
3. Filtre por data
4. ✅ Deve filtrar corretamente
5. Filtre por status
6. ✅ Deve mostrar apenas pedidos com aquele status

## ✅ Teste 11: Relatórios

1. No painel, clique em "📊 Relatórios"
2. ✅ Deve mostrar estatísticas do dia:
   - Total de pedidos
   - Pedidos entregues
   - Faturação total
   - Ticket médio
   - Por forma de pagamento

## ✅ Teste 12: Múltiplos Pedidos Simultâneos

1. Abra 3 abas do cliente
2. Faça pedido em cada aba (mesas diferentes)
3. ✅ Todos devem aparecer na fila
4. ✅ Devem estar ordenados por hora de criação
5. Atualize status de cada um
6. ✅ Cada cliente deve ver sua atualização

## ✅ Teste 13: Validação de Dados

### Pedido sem itens
1. Tente finalizar pedido sem adicionar produtos
2. ✅ Deve mostrar erro

### Telefone inválido
1. Digite telefone com menos de 9 dígitos
2. ✅ Deve mostrar erro

### Mesa inválida
1. Digite número de mesa que não existe (ex: 999)
2. ✅ Deve mostrar erro ou criar mesa virtual

## ✅ Teste 14: Responsividade

### Desktop
1. Abra em tela cheia
2. ✅ Layout deve estar organizado
3. ✅ Todos os elementos visíveis

### Tablet
1. Redimensione para 768px
2. ✅ Layout deve adaptar
3. ✅ Menu deve ser responsivo

### Mobile
1. Abra DevTools (F12)
2. Ative modo mobile (iPhone/Android)
3. ✅ Layout deve ser mobile-first
4. ✅ Botões devem ser touch-friendly
5. ✅ Texto deve ser legível

## ✅ Teste 15: Performance

### Tempo de Carregamento
1. Abra DevTools → Network
2. Recarregue página
3. ✅ Deve carregar em menos de 2 segundos

### Tamanho do Bundle
1. Build de produção: `npm run build`
2. ✅ Bundle deve ser menor que 500KB

### Socket.IO
1. Verifique conexão no console
2. ✅ Deve conectar em menos de 1 segundo
3. ✅ Atualizações devem ser instantâneas

## 🐛 Problemas Comuns

### "Cannot connect to API"
**Solução**: Verifique se backend está rodando

### "CORS Error"
**Solução**: Verifique CORS no `backend/src/server.js`

### "Socket disconnected"
**Solução**: Reinicie backend

### "Mesa inválida"
**Solução**: Execute seed: `node backend/src/db/seed.js`

### Scanner não funciona
**Solução**: Use HTTPS ou digite código da mesa

## 📊 Checklist Final

### Backend
- [ ] Servidor rodando
- [ ] Banco de dados conectado
- [ ] Seed executado
- [ ] Socket.IO funcionando
- [ ] CORS configurado

### Cliente
- [ ] Aplicação rodando
- [ ] Cardápio carregando
- [ ] Pedidos sendo criados
- [ ] Socket.IO conectado
- [ ] Notificações funcionando

### Painel
- [ ] Login funcionando
- [ ] Fila mostrando pedidos
- [ ] Status sendo atualizado
- [ ] Socket.IO conectado
- [ ] Notificações funcionando

### Funcionalidades
- [ ] Fazer pedido (mesa física)
- [ ] Fazer pedido (link único)
- [ ] Atualizar status
- [ ] Acompanhar pedido
- [ ] Ver histórico
- [ ] Ver relatórios
- [ ] Gerar links únicos
- [ ] Scanner QR (HTTPS)

## 🎯 Critérios de Sucesso

✅ **Sistema Aprovado** se:
- Todos os testes passarem
- Sem erros no console
- Atualizações em tempo real funcionando
- Interface responsiva
- Performance adequada

⚠️ **Revisar** se:
- Alguns testes falharem
- Erros ocasionais no console
- Atualizações lentas

❌ **Reprovar** se:
- Muitos testes falharem
- Sistema não funciona
- Erros críticos

## 📝 Relatório de Testes

Após completar todos os testes, documente:

```markdown
## Relatório de Testes - [Data]

### Ambiente
- SO: Windows/Mac/Linux
- Navegador: Chrome/Firefox/Safari
- Versão: X.X.X

### Resultados
- Testes Passados: X/15
- Testes Falhados: X/15
- Taxa de Sucesso: XX%

### Problemas Encontrados
1. [Descrição do problema]
2. [Descrição do problema]

### Observações
- [Observação 1]
- [Observação 2]

### Conclusão
[Sistema aprovado/reprovado]
```

---

**Tempo estimado**: 45-60 minutos
**Última atualização**: 17 de Maio de 2026
**Versão**: 2.0.0
