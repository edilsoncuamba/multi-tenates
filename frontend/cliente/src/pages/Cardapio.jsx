import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Utensils, Search, Loader } from 'lucide-react';
import { useCarrinho } from '../context/CarrinhoContext';
import { buscarCardapioDaLoja } from '../services/api';
import ProdutoCard from '../components/ProdutoCard';
import CarrinhoBar from '../components/CarrinhoBar';
import '../styles/Cardapio.css';

function Cardapio() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { setMesaId, setMesaNumero, setLanchonete, lanchonete } = useCarrinho();
  
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState({});
  const [categoriaActiva, setCategoriaActiva] = useState('');

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    try {
      setLoading(true);
      setErro(null);
      
      // Usar fila única
      setMesaId(999);
      setMesaNumero('Fila Única');
      
      // Buscar cardápio da loja específica
      const cardapio = await buscarCardapioDaLoja(slug);
      
      setLanchonete(cardapio.lanchonete);
      setProdutos(cardapio.produtos);
      setCategorias(cardapio.porCategoria);
      if (Object.keys(cardapio.porCategoria).length > 0) {
        setCategoriaActiva(Object.keys(cardapio.porCategoria)[0]);
      }
      
    } catch (err) {
      console.error('Erro ao carregar:', err);
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Scroll Spy Logic
  useEffect(() => {
    const handleScroll = () => {
      const categoryElements = Object.keys(categorias).map(cat => 
        document.getElementById(`category-${cat}`)
      ).filter(Boolean);

      let currentActive = categoriaActiva;
      
      for (const el of categoryElements) {
        const rect = el.getBoundingClientRect();
        // Offset of 150px accounts for sticky header and tabs
        if (rect.top <= 150 && rect.bottom > 150) {
          currentActive = el.id.replace('category-', '');
          break;
        }
      }

      if (currentActive !== categoriaActiva && currentActive) {
        setCategoriaActiva(currentActive);
        
        // Scroll the tab bar if active tab is not visible
        const tabEl = document.getElementById(`tab-${currentActive}`);
        if (tabEl) {
          tabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [categorias, categoriaActiva]);

  const scrollToCategory = (cat) => {
    setCategoriaActiva(cat);
    const el = document.getElementById(`category-${cat}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 130;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <Loader className="spinner" size={48} />
        <p>A carregar cardápio...</p>
      </div>
    );
  }

  if (erro) {
    return (
      <div className="container" style={{ padding: '20px' }}>
        <div className="error">{erro}</div>
        <button className="btn btn-primary" onClick={carregarDados}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="cardapio-page">
      <motion.header 
        className="cardapio-header"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="header-content">
          <Utensils size={32} className="header-icon" />
          <div>
            <h1>{lanchonete?.nome || 'Lanchonete'}</h1>
            <p className="mesa-info">Faça o seu pedido</p>
          </div>
        </div>
      </motion.header>

      {lanchonete?.bannerActivo && lanchonete?.bannerUrl && (
        <div className="promotional-banner" style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '10px 20px' }}>
          <img 
            src={lanchonete.bannerUrl} 
            alt="Promoção" 
            style={{ width: '100%', borderRadius: '12px', objectFit: 'cover', maxHeight: '200px' }} 
          />
        </div>
      )}

      <div className="categorias-tabs" style={{ scrollBehavior: 'smooth' }}>
        {Object.keys(categorias).map(cat => (
          <motion.button
            key={cat}
            id={`tab-${cat}`}
            className={`categoria-tab ${categoriaActiva === cat ? 'activa' : ''}`}
            onClick={() => scrollToCategory(cat)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </motion.button>
        ))}
      </div>

      <div className="produtos-container" style={{ paddingBottom: '120px' }}>
        {Object.keys(categorias).map(cat => (
          <div key={cat} id={`category-${cat}`} style={{ paddingTop: '20px', margin: '0 auto', maxWidth: '1200px' }}>
            <h2 style={{ padding: '0 20px', color: 'var(--gray-900)', marginBottom: '15px' }}>
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </h2>
            <div className="produtos-grid">
              {categorias[cat].map((produto, index) => (
                <motion.div
                  key={produto.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ delay: (index % 5) * 0.05 }}
                >
                  <ProdutoCard produto={produto} />
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {produtos.length === 0 && (
        <motion.div 
          className="empty-state"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Search size={48} className="empty-icon" />
          <p>Nenhum produto nesta categoria</p>
        </motion.div>
      )}

      <CarrinhoBar />
    </div>
  );
}

export default Cardapio;
