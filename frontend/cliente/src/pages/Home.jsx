import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Utensils, QrCode, ArrowRight, MapPin, Clock, Sparkles } from 'lucide-react';
import QRScanner from '../components/QRScanner';
import '../styles/Home.css';

function Home() {
  const navigate = useNavigate();
  const [escaneando, setEscaneando] = useState(false);
  const [erro, setErro] = useState(null);
  const [numeroMesa, setNumeroMesa] = useState('');
  const [lanchoneteSlug, setLanchoneteSlug] = useState('');

  const handleSubmitSlug = (e) => {
    e.preventDefault();
    if (lanchoneteSlug && lanchoneteSlug.trim() !== '') {
      navigate(`/${lanchoneteSlug.trim()}`);
    } else {
      setErro('Por favor, digite o ID da lanchonete');
    }
  };

  const handleScanSuccess = (decodedText) => {
    console.log('QR Code escaneado:', decodedText);
    
    try {
      const url = new URL(decodedText);
      const pathname = url.pathname;
      const searchParams = url.search;
      
      // Se tiver slug, navega para o slug correspondente
      if (pathname.length > 1) {
        navigate(pathname + searchParams);
      } else {
        setErro('QR code inválido. Não foi possível identificar a lanchonete.');
        setEscaneando(false);
      }
    } catch (err) {
      console.error('Erro ao processar QR code:', err);
      // Fallback: tentar usar o texto como slug se não for URL válida
      if (decodedText && !decodedText.includes('/')) {
         navigate(`/${decodedText}`);
      } else {
         setErro('QR code inválido.');
         setEscaneando(false);
      }
    }
  };

  const handleScanError = (errorMessage) => {
    console.error('Erro no scanner:', errorMessage);
    
    if (errorMessage.includes('https') || errorMessage.includes('secure')) {
      setErro('Câmera requer HTTPS. Acesso negado.');
      setEscaneando(false);
    } else {
      setErro(errorMessage);
    }
  };

  const iniciarScanner = () => {
    setErro(null);
    setEscaneando(true);
  };

  const cancelarScanner = () => {
    setEscaneando(false);
    setErro(null);
  };

  return (
    <div className="home-page">
      <div className="home-container">
        <motion.header 
          className="home-header"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div 
            className="logo"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <Utensils size={48} strokeWidth={2.5} />
          </motion.div>
          <h1>Sistema de Pedidos SaaS</h1>
          <p className="subtitle">Peça na sua lanchonete favorita</p>
        </motion.header>

        {!escaneando ? (
          <motion.div 
            className="home-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <div className="welcome-card">
              <div className="welcome-icon">
                <Sparkles size={32} className="sparkle-icon" />
              </div>
              <h2>Bem-vindo!</h2>
              <p>Escaneie o QR Code ou digite o ID fornecido pelo restaurante para aceder ao cardápio.</p>
              
              <form onSubmit={handleSubmitSlug} className="codigo-rapido" style={{ marginTop: '20px' }}>
                <div className="input-group-inline">
                  <input
                    type="text"
                    value={lanchoneteSlug}
                    onChange={(e) => setLanchoneteSlug(e.target.value)}
                    placeholder="ID da Lanchonete (ex: lanchonete-da-fatima)"
                    className="input-codigo-inline"
                    autoFocus
                  />
                  <motion.button 
                    type="submit" 
                    className="btn btn-primary btn-inline"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Acessar <ArrowRight size={20} />
                  </motion.button>
                </div>
              </form>

              <div className="divider">
                <span>ou</span>
              </div>

              <motion.button 
                className="btn btn-secondary btn-large" 
                onClick={iniciarScanner}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <QrCode size={24} />
                Escanear QR Code
              </motion.button>
            </div>

            {erro && (
              <motion.div 
                className="error-message"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <p>⚠️ {erro}</p>
                <button className="btn btn-secondary" onClick={() => setErro(null)}>
                  OK
                </button>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div 
            className="scanner-section"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="scanner-header">
              <h2>Escaneie o QR Code</h2>
              <p>Posicione o QR code dentro da área marcada</p>
            </div>

            <QRScanner 
              onScanSuccess={handleScanSuccess}
              onScanError={handleScanError}
            />

            <motion.button 
              className="btn btn-secondary btn-cancelar" 
              onClick={cancelarScanner}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              ← Voltar
            </motion.button>

            {erro && (
              <motion.div 
                className="error-message"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <p>⚠️ {erro}</p>
                <button className="btn btn-info" onClick={cancelarScanner}>
                  Tentar Novamente
                </button>
              </motion.div>
            )}
          </motion.div>
        )}

        <motion.footer 
          className="home-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <p><MapPin size={16} className="inline-icon" /> Maputo, Moçambique</p>
        </motion.footer>
      </div>
    </div>
  );
}

export default Home;
