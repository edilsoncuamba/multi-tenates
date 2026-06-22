import { createContext, useContext, useState, useEffect } from 'react';

const CarrinhoContext = createContext();

export function CarrinhoProvider({ children }) {
  const [carrinho, setCarrinho] = useState([]);
  const [mesaId, setMesaId] = useState(null);
  const [mesaNumero, setMesaNumero] = useState(null);
  const [lanchonete, setLanchonete] = useState(null);

  // Carregar carrinho do localStorage
  useEffect(() => {
    const carrinhoSalvo = localStorage.getItem('carrinho');
    if (carrinhoSalvo) {
      setCarrinho(JSON.parse(carrinhoSalvo));
    }
  }, []);

  // Salvar carrinho no localStorage
  useEffect(() => {
    localStorage.setItem('carrinho', JSON.stringify(carrinho));
  }, [carrinho]);

  const adicionarItem = (produto) => {
    setCarrinho(prev => {
      const itemExiste = prev.find(item => item.id === produto.id);
      
      if (itemExiste) {
        if (produto.estoque !== null && itemExiste.quantidade >= produto.estoque) {
          alert(`Stock máximo atingido (${produto.estoque} unidades)`);
          return prev;
        }
        return prev.map(item =>
          item.id === produto.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }
      
      if (produto.estoque !== null && produto.estoque <= 0) {
        alert('Este produto está esgotado.');
        return prev;
      }
      
      return [...prev, { ...produto, quantidade: 1 }];
    });
  };

  const removerItem = (produtoId) => {
    setCarrinho(prev => {
      const item = prev.find(item => item.id === produtoId);
      
      if (item && item.quantidade > 1) {
        return prev.map(item =>
          item.id === produtoId
            ? { ...item, quantidade: item.quantidade - 1 }
            : item
        );
      }
      
      return prev.filter(item => item.id !== produtoId);
    });
  };

  const limparCarrinho = () => {
    setCarrinho([]);
    localStorage.removeItem('carrinho');
  };

  const calcularTotal = () => {
    return carrinho.reduce((total, item) => {
      return total + (Number(item.preco) * item.quantidade);
    }, 0);
  };

  const totalItens = carrinho.reduce((total, item) => total + item.quantidade, 0);

  return (
    <CarrinhoContext.Provider value={{
      carrinho,
      mesaId,
      mesaNumero,
      lanchonete,
      setMesaId,
      setMesaNumero,
      setLanchonete,
      adicionarItem,
      removerItem,
      limparCarrinho,
      calcularTotal,
      totalItens
    }}>
      {children}
    </CarrinhoContext.Provider>
  );
}

export function useCarrinho() {
  const context = useContext(CarrinhoContext);
  if (!context) {
    throw new Error('useCarrinho deve ser usado dentro de CarrinhoProvider');
  }
  return context;
}
