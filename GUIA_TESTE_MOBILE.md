# 📱 Guia de Teste Mobile - Lanchonete Digital

## 🎯 Como Testar no Telemóvel

### **📋 Pré-requisitos:**
- ✅ Computador e telemóvel na **mesma rede WiFi**
- ✅ Backend rodando no computador
- ✅ IP configurado corretamente

---

## 🛠️ Configuração Automática

### **Opção 1: Script Automático (Recomendado)**
```bash
# Execute no diretório raiz do projeto
configurar-ip-mobile.bat
```

**O script faz automaticamente:**
- 🔍 Detecta o IP local da máquina
- ⚙️ Configura todos os .env files
- 📝 Exibe URLs para teste

### **Opção 2: Configuração Manual**
Se o script não funcionar, configure manualmente:

1. **Descobrir IP:**
   ```bash
   ipconfig | findstr "IPv4"
   ```
   **Resultado esperado:** `IPv4 Address: 192.168.x.x`

2. **Configurar arquivos** (substituir `192.168.x.x` pelo seu IP):
   - `backend\.env` → `BASE_URL=http://192.168.x.x:3000`
   - `frontend\cliente\.env` → `VITE_API_URL=http://192.168.x.x:3000`
   - `frontend\painel\.env` → `VITE_API_URL=http://192.168.x.x:3000`

---

## 🚀 Iniciar Serviços

### **1. Backend:**
```bash
cd backend
npm start
```
**Verificar:** http://192.168.0.113:3000

### **2. Frontend Cliente:**
```bash
cd frontend/cliente
npm run dev -- --host 0.0.0.0
```
**Verificar:** http://192.168.0.113:5173

### **3. Frontend Painel:**
```bash
cd frontend/painel
npm run dev -- --host 0.0.0.0
```
**Verificar:** http://192.168.0.113:5174

---

## 📱 Teste no Telemóvel

### **URLs para acessar do telemóvel:**

| Serviço | URL Desktop | URL Mobile |
|---------|-------------|------------|
| Backend API | http://localhost:3000 | http://192.168.0.113:3000 |
| Cliente PWA | http://localhost:5173 | http://192.168.0.113:5173 |
| Painel Admin | http://localhost:5174 | http://192.168.0.113:5174 |

### **🔗 Link Direto da Loja (Mobile):**
```
http://192.168.0.113:5173/lanchonete-da-fatima
```

---

## 📋 Cenário de Teste Completo

### **1. Preparação:**
1. ✅ Execute `configurar-ip-mobile.bat`
2. ✅ Inicie backend e frontends
3. ✅ Verifique URLs no navegador do PC

### **2. Teste no Telemóvel:**
1. **Conectar à mesma WiFi** que o computador
2. **Abrir navegador** no telemóvel
3. **Acessar:** http://192.168.0.113:5173/lanchonete-da-fatima
4. **Testar fluxo completo:**
   - ✅ Carregar cardápio
   - ✅ Adicionar produtos ao carrinho
   - ✅ Fazer pedido
   - ✅ Acompanhar status

### **3. Teste do Painel (Mobile):**
1. **Acessar:** http://192.168.0.113:5174
2. **Login:** admin@lanchonete.mz / admin123
3. **Verificar:** Pedidos aparecem em tempo real

---

## 🔧 Resolução de Problemas

### **❌ "Não consegue carregar a página"**
**Causas possíveis:**
- Computador e telemóvel em redes WiFi diferentes
- Firewall bloqueando conexões
- Backend não está rodando

**Soluções:**
```bash
# 1. Verificar se backend está rodando
curl http://192.168.0.113:3000

# 2. Verificar firewall Windows
# Ir para: Firewall do Windows → Permitir app → Node.js

# 3. Verificar mesma rede
# Computador: ipconfig
# Telemóvel: Configurações → WiFi → Nome da rede deve ser igual
```

### **❌ "API connection failed"**
**Causa:** URLs não configuradas corretamente

**Solução:**
```bash
# Re-executar configuração
configurar-ip-mobile.bat

# Reiniciar serviços
npm start  # Backend
npm run dev  # Frontends
```

### **❌ "CORS error"**
**Causa:** IP não adicionado ao CORS

**Solução:** Já está configurado automaticamente no `server.js`

---

## 📊 Performance Mobile

### **Otimizações Implementadas:**
- ✅ **PWA Ready** - Funciona offline
- ✅ **Responsive Design** - Adapta a qualquer tela
- ✅ **Socket.io Mobile** - Notificações tempo real
- ✅ **Cache Inteligente** - Carregamento rápido
- ✅ **Compressão Gzip** - Menos dados

### **Teste de Performance:**
1. **Velocidade de carregamento:** < 3 segundos
2. **Uso de dados:** < 500KB primeira visita
3. **Offline:** Funciona sem internet
4. **Notificações:** Push quando pedido pronto

---

## 🌟 Funcionalidades Mobile

### **Cliente (Telemóvel):**
- 📱 Interface touch-friendly
- 🔄 Pull-to-refresh
- 🔔 Notificações push
- 📶 Funciona com 3G/4G
- 💾 Cache offline
- 🎵 Sons de notificação

### **Painel (Tablet/Mobile):**
- 👆 Interface adaptável
- ⏱️ Atualizações tempo real
- 🔊 Alertas sonoros
- 📊 Dashboard responsivo

---

## ✅ Checklist de Teste

- [ ] Script de configuração executado
- [ ] Backend respondendo no IP
- [ ] Frontend cliente acessível no IP
- [ ] Frontend painel acessível no IP
- [ ] Mesmo WiFi (PC e telemóvel)
- [ ] Cardápio carrega no telemóvel
- [ ] Pedido pode ser criado
- [ ] Tempo real funciona entre dispositivos
- [ ] PWA pode ser "instalada" no telemóvel

---

**🎯 Com esta configuração, o sistema funciona perfeitamente em qualquer dispositivo móvel na mesma rede!**