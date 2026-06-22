import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, ChevronRight } from 'lucide-react';
import { useCarrinho } from '../context/CarrinhoContext';
import { useMemo } from 'react';
import '../styles/CarrinhoBar.css';

function CarrinhoBar() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { totalItens, calcularTotal, lanchonete } = useCarrinho();

  // Memoizar cálculos para evitar re-renders desnecessários
  const total = useMemo(() => calcularTotal(), [calcularTotal]);
  const itensTexto = useMemo(() => 
    `${totalItens} ${totalItens === 1 ? 'item' : 'itens'}`, 
    [totalItens]
  );
  const totalFormatado = useMemo(() => 
    total.toFixed(2).replace('.', ',') + ' MT', 
    [total]
  );

  const handleVerCarrinho = useMemo(() => () => {
    const baseUrl = slug || lanchonete?.slug;
    if (baseUrl) {
      navigate(`/${baseUrl}/resumo`);
    } else {
      console.error('Slug da loja não encontrado');
    }
  }, [slug, lanchonete?.slug, navigate]);

  if (totalItens === 0) return null;

  return (
    <motion.div 
      className="carrinho-bar"
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="carrinho-info">
        <div className="carrinho-badge">
          <ShoppingCart size={20} />
          <span className="carrinho-count">{totalItens}</span>
        </div>
        <div className="carrinho-detalhes">
          <span className="carrinho-itens-text">
            {itensTexto}
          </span>
          <span className="carrinho-total">
            {totalFormatado}
          </span>
        </div>
      </div>
      <motion.button
        className="btn btn-primary btn-ver-carrinho"
        onClick={handleVerCarrinho}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        Ver Carrinho
        <ChevronRight size={20} />
      </motion.button>
    </motion.div>
  );
}

export default CarrinhoBar;
