const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

// Obter IP local automaticamente
const { execSync } = require('child_process');

function obterIPLocal() {
  try {
    const output = execSync('ipconfig | findstr "IPv4"', { encoding: 'utf8' });
    const match = output.match(/IPv4 Address[^:]*:\s*([0-9.]+)/);
    return match ? match[1] : '192.168.0.113';
  } catch (err) {
    console.log('⚠️ Erro ao obter IP, usando padrão 192.168.0.113');
    return '192.168.0.113';
  }
}

async function gerarQRMobile() {
  const IP_LOCAL = obterIPLocal();
  
  console.log('📱 Gerando QR Codes para acesso mobile...');
  console.log('🌐 IP Local:', IP_LOCAL);

  // URLs para QR Codes
  const urls = {
    cliente: `http://${IP_LOCAL}:5173/lanchonete-da-fatima`,
    painel: `http://${IP_LOCAL}:5174`,
    api: `http://${IP_LOCAL}:3000`
  };

  // Criar diretório se não existir
  const qrDir = path.join(__dirname, 'qr_codes_mobile');
  if (!fs.existsSync(qrDir)) {
    fs.mkdirSync(qrDir, { recursive: true });
  }

  try {
    // Gerar QR Code para Cliente (Principal)
    const qrCliente = await QRCode.toDataURL(urls.cliente, {
      width: 300,
      margin: 2,
      color: {
        dark: '#085041',
        light: '#FFFFFF'
      }
    });

    // Gerar QR Code para Painel
    const qrPainel = await QRCode.toDataURL(urls.painel, {
      width: 300,
      margin: 2,
      color: {
        dark: '#e63946',
        light: '#FFFFFF'
      }
    });

    // HTML para exibir QR Codes
    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-PT">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>📱 QR Codes - Acesso Mobile</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #085041 0%, #0a6b5d 100%);
            color: white;
            padding: 20px;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .header h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }
        .header p {
            font-size: 1.2rem;
            opacity: 0.9;
        }
        .qr-container {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 30px;
            max-width: 800px;
            width: 100%;
        }
        .qr-card {
            background: white;
            border-radius: 20px;
            padding: 30px;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            transition: transform 0.3s ease;
        }
        .qr-card:hover {
            transform: translateY(-5px);
        }
        .qr-card h3 {
            color: #333;
            font-size: 1.5rem;
            margin-bottom: 15px;
        }
        .qr-card img {
            width: 200px;
            height: 200px;
            margin: 20px 0;
            border-radius: 10px;
        }
        .url {
            background: #f8f9fa;
            color: #495057;
            padding: 10px;
            border-radius: 8px;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
            word-break: break-all;
            margin: 15px 0;
        }
        .instructions {
            background: rgba(255,255,255,0.1);
            border-radius: 15px;
            padding: 30px;
            margin-top: 40px;
            max-width: 600px;
            text-align: center;
        }
        .instructions h3 {
            margin-bottom: 20px;
            font-size: 1.4rem;
        }
        .instructions ol {
            text-align: left;
            line-height: 1.8;
        }
        .instructions li {
            margin-bottom: 10px;
        }
        .badge {
            display: inline-block;
            background: #28a745;
            color: white;
            padding: 5px 15px;
            border-radius: 20px;
            font-size: 0.8rem;
            margin-top: 10px;
            font-weight: bold;
        }
        .ip-info {
            background: rgba(0,0,0,0.2);
            border-radius: 10px;
            padding: 15px;
            margin-bottom: 30px;
            text-align: center;
        }
        
        @media (max-width: 768px) {
            .header h1 { font-size: 2rem; }
            .qr-container { grid-template-columns: 1fr; }
            .qr-card { padding: 20px; }
            body { padding: 15px; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📱 Lanchonete Digital - Mobile</h1>
        <p>Escaneie os QR Codes para acesso rápido</p>
    </div>
    
    <div class="ip-info">
        <strong>🌐 IP da Máquina: ${IP_LOCAL}</strong><br>
        <small>Certifique-se que o telemóvel está na mesma rede WiFi</small>
    </div>

    <div class="qr-container">
        <div class="qr-card">
            <h3>🍔 App Cliente</h3>
            <img src="${qrCliente}" alt="QR Code Cliente">
            <div class="url">${urls.cliente}</div>
            <div class="badge">Para Clientes</div>
            <p style="color: #666; margin-top: 15px; font-size: 0.9rem;">
                Escaneie para fazer pedidos no telemóvel
            </p>
        </div>

        <div class="qr-card">
            <h3>⚙️ Painel Admin</h3>
            <img src="${qrPainel}" alt="QR Code Painel">
            <div class="url">${urls.painel}</div>
            <div class="badge" style="background: #dc3545;">Para Funcionários</div>
            <p style="color: #666; margin-top: 15px; font-size: 0.9rem;">
                Login: admin@lanchonete.mz / admin123
            </p>
        </div>
    </div>

    <div class="instructions">
        <h3>📋 Como Usar:</h3>
        <ol>
            <li><strong>Execute os serviços:</strong> Backend + Frontend rodando</li>
            <li><strong>Mesma rede WiFi:</strong> PC e telemóvel conectados</li>
            <li><strong>Escaneie QR:</strong> Use a câmera do telemóvel</li>
            <li><strong>Teste:</strong> Faça um pedido completo</li>
        </ol>
        <p style="margin-top: 20px;">
            <strong>💡 Dica:</strong> Salve esta página nos favoritos para acesso rápido aos QR Codes
        </p>
    </div>

    <script>
        // Auto-refresh a cada 30 segundos para garantir conectividade
        setTimeout(() => {
            if (navigator.onLine) {
                fetch('${urls.api}/health').catch(() => {
                    document.body.style.background = 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)';
                    document.querySelector('.header p').innerHTML = '⚠️ Backend desconectado - Verifique se está rodando';
                });
            }
        }, 2000);
    </script>
</body>
</html>`;

    // Salvar HTML
    const htmlPath = path.join(qrDir, 'qr_mobile_access.html');
    fs.writeFileSync(htmlPath, htmlContent);

    console.log('✅ QR Codes gerados com sucesso!');
    console.log('📄 Arquivo:', htmlPath);
    console.log('🔗 URLs geradas:');
    console.log('   📱 Cliente:', urls.cliente);
    console.log('   ⚙️ Painel:', urls.painel);
    console.log('   🔧 API:', urls.api);
    console.log('');
    console.log('📱 Para testar no mobile:');
    console.log('1. Abra:', htmlPath);
    console.log('2. Escaneie o QR Code com o telemóvel');
    console.log('3. Certifique-se que estão na mesma rede WiFi');

  } catch (err) {
    console.error('❌ Erro ao gerar QR Codes:', err);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  gerarQRMobile();
}

module.exports = { gerarQRMobile, obterIPLocal };