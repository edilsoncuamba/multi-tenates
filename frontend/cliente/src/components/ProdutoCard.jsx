import { motion } from 'framer-motion';
import { Plus, Minus, Utensils } from 'lucide-react';
import { useCarrinho } from '../context/CarrinhoContext';
import '../styles/ProdutoCard.css';

function ProdutoCard({ produto }) {
  const { carrinho, adicionarItem, removerItem } = useCarrinho();
  
  const itemNoCarrinho = carrinho.find(item => item.id === produto.id);
  const quantidade = itemNoCarrinho ? itemNoCarrinho.quantidade : 0;
  const esgotado = produto.estoque !== null && produto.estoque <= 0;

  return (
    <motion.div 
      className={`produto-card ${esgotado ? 'esgotado' : ''}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <div className="produto-icon-container">
        <Utensils size={32} className="text-gray-400" />
      </div>
      
      <div className="produto-info">
        <h3 className="produto-nome">{produto.nome}</h3>
        {produto.descricao && (
          <p className="produto-descricao">{produto.descricao}</p>
        )}
        <p className="produto-preco">
          {Number(produto.preco).toFixed(2).replace('.', ',')} MT
        </p>
        {esgotado && (
          <span className="badge badge-danger" style={{ marginTop: '8px', display: 'inline-block' }}>Esgotado</span>
        )}
      </div>

      <div className="produto-acoes">
        {esgotado ? (
          <button className="btn btn-secondary btn-adicionar" disabled style={{ opacity: 0.5 }}>
            Sem Stock
          </button>
        ) : quantidade === 0 ? (
          <button
            className="btn btn-primary btn-adicionar"
            onClick={() => adicionarItem(produto)}
          >
            <Plus size={18} />
            Adicionar
          </button>
        ) : (
          <div className="quantidade-controls">
            <button
              className="btn-quantidade"
              onClick={() => removerItem(produto.id)}
            >
              <Minus size={16} />
            </button>
            <span className="quantidade-display">{quantidade}</span>
            <button
              className="btn-quantidade"
              onClick={() => {
                if (produto.estoque !== null && quantidade >= produto.estoque) {
                  alert(`Stock máximo atingido (${produto.estoque} unidades)`);
                  return;
                }
                adicionarItem(produto);
              }}
              disabled={produto.estoque !== null && quantidade >= produto.estoque}
            >
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>

      {quantidade > 0 && produto.recomendacoes && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="produto-recomendacao"
        >
          <strong>💡 Dica:</strong> {produto.recomendacoes}
        </motion.div>
      )}
    </motion.div>
  );
}

export default ProdutoCard;
