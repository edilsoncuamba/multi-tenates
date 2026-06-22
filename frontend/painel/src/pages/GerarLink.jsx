import { useState } from 'react';
import { Download, Share2, Copy, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import '../styles/GerarLink.css';

function GerarLink() {
  const { usuario } = useAuth();
  const [copiado, setCopiado] = useState(false);
  
  // Usar o slug da lanchonete logada para construir o link único e correto
  const slug = usuario?.lanchonete?.slug;
  const nomeLoja = usuario?.lanchonete?.nome || 'Lanchonete';
  
  // URL base do app de cliente (porta 5173)
  const clienteBaseUrl = window.location.origin.replace(':5174', ':5173');
  
  // Link único da lanchonete com o slug
  const linkDaLoja = slug ? `${clienteBaseUrl}/${slug}` : clienteBaseUrl;
  
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(linkDaLoja)}`;

  const copiarLink = () => {
    navigator.clipboard.writeText(linkDaLoja);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const baixarQRCode = () => {
    fetch(qrUrl)
      .then(response => response.blob())
      .then(blob => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `qrcode-${slug || 'lanchonete'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      });
  };

  const compartilharLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${nomeLoja} - Fazer Pedido`,
          text: `Faça o seu pedido em ${nomeLoja}!`,
          url: linkDaLoja
        });
      } catch (err) {
        console.log('Erro ao compartilhar:', err);
      }
    } else {
      copiarLink();
    }
  };

  if (!slug) {
    return (
      <Layout>
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)' }}>Não foi possível obter o link da sua lanchonete. Contacte o administrador.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="gerar-link-page">
        <div className="page-header">
          <h1>QR Code da {nomeLoja}</h1>
          <p>Link único da sua lanchonete. Partilhe com os seus clientes!</p>
        </div>

        <div className="resultado-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
          
          {/* Link da loja */}
          <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>URL único da sua loja:</p>
            <strong style={{ color: 'var(--primary-color)', fontSize: '16px', wordBreak: 'break-all' }}>{linkDaLoja}</strong>
          </div>

          <div className="qrcode-section">
            <div className="qrcode-container" style={{ margin: '20px auto', background: 'white', padding: '16px', borderRadius: '16px', display: 'inline-block' }}>
              <img src={qrUrl} alt={`QR Code ${nomeLoja}`} style={{ width: '250px', height: '250px' }} />
            </div>
            
            <p className="descricao-link">
              Quando o cliente escaneia este QR Code, é levado diretamente para o cardápio da <strong>{nomeLoja}</strong> e pode fazer o pedido.
            </p>
          </div>

          <div className="link-section" style={{ marginTop: '32px' }}>
            <label>Link para partilhar:</label>
            <div className="link-display">
              <input 
                type="text" 
                value={linkDaLoja} 
                readOnly 
                className="link-input"
              />
              <button 
                className="btn btn-secondary"
                onClick={copiarLink}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {copiado ? <><CheckCircle size={18} /> Copiado</> : <><Copy size={18} /> Copiar</>}
              </button>
            </div>
          </div>

          <div className="acoes-grid" style={{ display: 'flex', gap: '16px', marginTop: '32px' }}>
            <button 
              className="btn btn-primary btn-lg"
              onClick={baixarQRCode}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flex: 1 }}
            >
              <Download size={20} />
              Baixar QR Code
            </button>

            <button 
              className="btn btn-secondary btn-lg"
              onClick={compartilharLink}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flex: 1 }}
            >
              <Share2 size={20} />
              Partilhar Link
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default GerarLink;

