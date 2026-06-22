import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Cardapio from './pages/Cardapio';
import PedidoLink from './pages/PedidoLink';
import Resumo from './pages/Resumo';
import Confirmacao from './pages/Confirmacao';
import AcompanharPedido from './pages/AcompanharPedido';
import { CarrinhoProvider } from './context/CarrinhoContext';
import OfflineBanner from './components/OfflineBanner';

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <CarrinhoProvider>
        <OfflineBanner />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/:slug" element={<Cardapio />} />
          <Route path="/:slug/resumo" element={<Resumo />} />
          <Route path="/:slug/confirmacao/:ticketNum" element={<Confirmacao />} />
          <Route path="/:slug/pedido/:ticketNum" element={<AcompanharPedido />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </CarrinhoProvider>
    </BrowserRouter>
  );
}

export default App;
