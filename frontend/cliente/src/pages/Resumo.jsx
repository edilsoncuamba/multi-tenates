import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCarrinho } from '../context/CarrinhoContext';
import { criarPedido, buscarCardapioDaLoja } from '../services/api';
import { ShoppingCart, Smartphone, CreditCard, Banknote, ClipboardList, CheckCircle, ArrowLeft, Gift, MapPin, Store, Utensils, Sparkles } from 'lucide-react';
import '../styles/Resumo.css';

function Resumo() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { carrinho, mesaId, mesaNumero, lanchonete, calcularTotal, limparCarrinho, removerItem, adicionarItem } = useCarrinho();
  
  const [formaPagamento, setFormaPagamento] = useState('dinheiro');
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [telefone, setTelefone] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [tipoPedido, setTipoPedido] = useState('MESA');
  const [enderecoEntrega, setEnderecoEntrega] = useState('');
  const [mesaManual, setMesaManual] = useState('');
  const [cupomCodigo, setCupomCodigo] = useState('');
  const [cupomAplicado, setCupomAplicado] = useState(null);
  const [erroCupom, setErroCupom] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(null);
  const [pontosFidelidade, setPontosFidelidade] = useState(null);
  const [produtosRecomendados, setProdutosRecomendados] = useState([]);

  if (carrinho.length === 0) {
    return (
      <div className="container" style={{ padding: '40px 20px', textAlign: 'center' }}>
        <h2><ShoppingCart size={24} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} /> Carrinho vazio</h2>
        <p style={{ margin: '20px 0', color: 'var(--text-secondary)' }}>
          Adiciona produtos ao carrinho para continuar
        </p>
        <button className="btn btn-primary" onClick={() => navigate(-1)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <ArrowLeft size={18} /> <span>Voltar ao cardápio</span>
        </button>
      </div>
    );
  }

  async function handleValidarCupom() {
    if (!cupomCodigo) return;
    setErroCupom('');
    try {
      // Usar fetch direto para evitar importar api não exportada do context ou usar api.js existente
      const response = await fetch(`${import.meta.env.VITE_API_URL}/marketing/cupom/validar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: cupomCodigo, lanchoneteId: lanchonete?.id })
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.erro || 'Cupom inválido');
      }
      
      setCupomAplicado(data.cupom);
      setErroCupom('');
    } catch (err) {
      setErroCupom(err.message);
      setCupomAplicado(null);
    }
  }

  async function handleBuscarPontos(tel) {
    setTelefone(tel);
    if (tel.length >= 9 && lanchonete?.fidelidadeActiva) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/marketing/fidelidade/${lanchonete.id}/${tel}`);
        const data = await response.json();
        if (response.ok && data.pontos !== undefined) {
          setPontosFidelidade(data.pontos);
        }
      } catch (e) {
        // Ignora erros silenciosamente
      }
    } else {
      setPontosFidelidade(null);
    }
  }

  // Lógica de Upsell (Recomendações cruzadas)
  useEffect(() => {
    async function carregarRecomendacoes() {
      if (carrinho.length === 0 || !slug) return;
      try {
        // Obter IDs recomendados de todos os itens do carrinho
        const idsRecomendados = new Set();
        carrinho.forEach(item => {
          if (item.recomendacoes) {
            item.recomendacoes.split(',').forEach(id => idsRecomendados.add(Number(id.trim())));
          }
        });
        
        if (idsRecomendados.size === 0) return;

        // Filtrar os IDs que JÁ ESTÃO no carrinho
        const idsNoCarrinho = new Set(carrinho.map(item => item.id));
        const idsFiltrados = [...idsRecomendados].filter(id => !idsNoCarrinho.has(id));
        
        if (idsFiltrados.length === 0) return;

        // Buscar cardápio
        const cardapio = await buscarCardapioDaLoja(slug);
        
        // Encontrar os produtos completos
        const recomendacoes = cardapio.produtos.filter(p => idsFiltrados.includes(p.id));
        
        setProdutosRecomendados(recomendacoes.slice(0, 3)); // Mostrar no máximo 3
      } catch (err) {
        console.error("Erro ao carregar recomendações:", err);
      }
    }
    carregarRecomendacoes();
  }, [carrinho, slug]);

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!formaPagamento) {
      setErro('Escolhe uma forma de pagamento');
      return;
    }
    
    if (smsOptIn && !telefone) {
      setErro('Introduz o número de telefone para receber SMS');
      return;
    }

    if (tipoPedido === 'DELIVERY' && (!enderecoEntrega || enderecoEntrega.trim() === '')) {
      setErro('Introduz o endereço de entrega completo (Bairro, Rua, Referência)');
      return;
    }

    // Removida validação de mesaManual pois é fila única
    
    try {
      setLoading(true);
      setErro(null);
      
      const dados = {
        lanchoneteId: lanchonete?.id,
        mesaNumero: 999,
        mesaId,
        itens: carrinho.map(item => ({
          produtoId: item.id,
          quantidade: item.quantidade
        })),
        formaPagamento,
        smsOptIn: telefone ? true : false,
        telefoneSms: telefone || null,
        observacoes: observacoes || null,
        cupomCodigo: cupomAplicado ? cupomAplicado.codigo : null,
        tipoPedido,
        enderecoEntrega: tipoPedido === 'DELIVERY' ? enderecoEntrega : null,
        taxaEntrega: tipoPedido === 'DELIVERY' ? lanchonete?.taxaEntregaBase || 0 : 0
      };
      
      const resultado = await criarPedido(dados);
      
      limparCarrinho();
      navigate(`/${slug}/confirmacao/${resultado.pedido.ticketNum}`);
      
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  let total = calcularTotal();
  
  if (tipoPedido === 'DELIVERY' && lanchonete?.taxaEntregaBase) {
    total += Number(lanchonete.taxaEntregaBase);
  }
  
  let desconto = 0;
  
  if (cupomAplicado) {
    if (cupomAplicado.descontoPercent) {
      desconto = (total * Number(cupomAplicado.descontoPercent)) / 100;
    } else if (cupomAplicado.descontoFixo) {
      desconto = Number(cupomAplicado.descontoFixo);
    }
    if (desconto > total) desconto = total;
    total -= desconto;
  }

  return (
    <div className="resumo-page">
      <header className="resumo-header">
        <button className="btn-voltar" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ArrowLeft size={16} /> Voltar
        </button>
        <h1>Resumo do Pedido</h1>
        {tipoPedido === 'MESA' && <div className="mesa-badge">Fila</div>}
      </header>

      <form className="container" onSubmit={handleSubmit}>
        {erro && <div className="error">{erro}</div>}
        
        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={20} /> Como queres receber?
          </h2>
          <div className="pagamento-opcoes" style={{ marginTop: '10px' }}>
            <label className={`pagamento-opcao ${tipoPedido === 'MESA' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="tipoPedido"
                value="MESA"
                checked={tipoPedido === 'MESA'}
                onChange={() => setTipoPedido('MESA')}
              />
              <span className="opcao-content">
                <span className="opcao-icon"><Utensils size={24} /></span>
                <span>No Local</span>
              </span>
            </label>
            
            {lanchonete?.permiteTakeaway && (
              <label className={`pagamento-opcao ${tipoPedido === 'TAKEAWAY' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="tipoPedido"
                  value="TAKEAWAY"
                  checked={tipoPedido === 'TAKEAWAY'}
                  onChange={() => setTipoPedido('TAKEAWAY')}
                />
                <span className="opcao-content">
                  <span className="opcao-icon"><Store size={24} /></span>
                  <span>Levantar <small>(Takeaway)</small></span>
                </span>
              </label>
            )}
            
            {lanchonete?.permiteDelivery && (
              <label className={`pagamento-opcao ${tipoPedido === 'DELIVERY' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="tipoPedido"
                  value="DELIVERY"
                  checked={tipoPedido === 'DELIVERY'}
                  onChange={() => setTipoPedido('DELIVERY')}
                />
                <span className="opcao-content">
                  <span className="opcao-icon"><MapPin size={24} /></span>
                  <span>Entregar em Casa</span>
                </span>
              </label>
            )}
          </div>

          {tipoPedido === 'DELIVERY' && (
            <div style={{ marginTop: '15px' }}>
              <label style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Endereço Completo (Bairro, Rua, Ref.)</label>
              <textarea
                placeholder="Ex: Bairro Central, Rua de Kassuende, Prédio azul em frente a bomba..."
                value={enderecoEntrega}
                onChange={(e) => setEnderecoEntrega(e.target.value)}
                rows="3"
                style={{ width: '100%', marginTop: '5px' }}
                required
              />
            </div>
          )}


        </div>
        
        <div className="card itens-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingCart size={20} /> Itens do Pedido
          </h2>
          {carrinho.map(item => (
            <div key={item.id} className="item-resumo">
              <div className="item-info">
                <div className="item-icon-container">
                  <Utensils size={20} />
                </div>
                <div>
                  <p className="item-nome">{item.nome}</p>
                  <p className="item-preco">
                    {Number(item.preco).toFixed(2).replace('.', ',')} MT × {item.quantidade}
                  </p>
                </div>
              </div>
              <div className="item-acoes">
                <div className="quantidade-controls-small">
                  <button type="button" onClick={() => removerItem(item.id)}>−</button>
                  <span>{item.quantidade}</span>
                  <button type="button" onClick={() => adicionarItem(item)}>+</button>
                </div>
                <p className="item-subtotal">
                  {(Number(item.preco) * item.quantidade).toFixed(2).replace('.', ',')} MT
                </p>
              </div>
            </div>
          ))}
          
          <div style={{ marginTop: '15px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
            <div className="total-resumo" style={{ fontSize: '0.9em', color: 'var(--text-secondary)' }}>
              <span>Subtotal:</span>
              <span className="total-valor">{calcularTotal().toFixed(2).replace('.', ',')} MT</span>
            </div>
            
            {tipoPedido === 'DELIVERY' && lanchonete?.taxaEntregaBase > 0 && (
              <div className="total-resumo" style={{ fontSize: '0.9em', color: 'var(--text-secondary)' }}>
                <span>Taxa de Entrega:</span>
                <span className="total-valor">+ {Number(lanchonete.taxaEntregaBase).toFixed(2).replace('.', ',')} MT</span>
              </div>
            )}

            {cupomAplicado && (
              <div className="total-resumo" style={{ color: 'var(--success)', fontSize: '0.9em' }}>
                <span>Desconto ({cupomAplicado.codigo}):</span>
                <span className="total-valor">- {desconto.toFixed(2).replace('.', ',')} MT</span>
              </div>
            )}
            
            <div className="total-resumo" style={{ marginTop: '10px' }}>
              <span>Total a pagar:</span>
              <span className="total-valor">{total.toFixed(2).replace('.', ',')} MT</span>
            </div>
          </div>
        </div>

        {/* Upsell Section */}
        {produtosRecomendados.length > 0 && (
          <div className="card upsell-card" style={{ background: 'var(--primary-soft)', borderColor: 'var(--primary-soft)' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', marginBottom: '15px' }}>
              <Sparkles size={20} /> Que tal adicionar?
            </h2>
            <div className="upsell-grid" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {produtosRecomendados.map(produto => (
                <div key={produto.id} className="upsell-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--white)', padding: '12px', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)' }}>
                  <div>
                    <p style={{ fontWeight: '600', color: 'var(--gray-900)' }}>{produto.nome}</p>
                    <p style={{ color: 'var(--gray-500)', fontSize: '0.9em' }}>+ {Number(produto.preco).toFixed(2).replace('.', ',')} MT</p>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={() => adicionarItem(produto)} style={{ padding: '6px 12px', fontSize: '13px' }}>
                    Adicionar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Gift size={20} /> Tens um cupom?
          </h2>
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <input 
              type="text" 
              placeholder="Código do cupom" 
              value={cupomCodigo}
              onChange={e => setCupomCodigo(e.target.value.toUpperCase())}
              style={{ flex: 1 }}
              disabled={cupomAplicado !== null}
            />
            {!cupomAplicado ? (
              <button type="button" className="btn btn-secondary" onClick={handleValidarCupom}>Aplicar</button>
            ) : (
              <button type="button" className="btn btn-danger" onClick={() => { setCupomAplicado(null); setCupomCodigo(''); }}>Remover</button>
            )}
          </div>
          {erroCupom && <p style={{ color: 'red', marginTop: '5px', fontSize: '0.85em' }}>{erroCupom}</p>}
        </div>


          <div className="card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={20} /> Forma de Pagamento
            </h2>
            <div className="pagamento-opcoes">
              <label className={`pagamento-opcao disabled`} title="Em breve">
                <input
                  type="radio"
                  name="pagamento"
                  value="mpesa"
                  disabled
                />
                <span className="opcao-content">
                  <span className="opcao-icon" style={{ opacity: 0.5 }}><Smartphone size={24} /></span>
                  <span style={{ color: 'var(--text-tertiary)' }}>M-Pesa <small>(Brevemente)</small></span>
                </span>
              </label>
              
              <label className={`pagamento-opcao disabled`} title="Em breve">
                <input
                  type="radio"
                  name="pagamento"
                  value="emola"
                  disabled
                />
                <span className="opcao-content">
                  <span className="opcao-icon" style={{ opacity: 0.5 }}><CreditCard size={24} /></span>
                  <span style={{ color: 'var(--text-tertiary)' }}>e-Mola <small>(Brevemente)</small></span>
                </span>
              </label>
              
              <label className={`pagamento-opcao ${formaPagamento === 'dinheiro' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="pagamento"
                  value="dinheiro"
                  checked={formaPagamento === 'dinheiro'}
                  onChange={(e) => setFormaPagamento(e.target.value)}
                />
                <span className="opcao-content">
                  <span className="opcao-icon"><Banknote size={24} /></span>
                  <span>Dinheiro</span>
                </span>
              </label>
            </div>
            <p className="pagamento-nota">
              💡 Paga na caixa ao buscar o pedido
            </p>
          </div>

          <div className="card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Smartphone size={20} /> Programa de Fidelidade & SMS
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '10px', fontSize: '0.9em' }}>
              Insira o seu número para acumular pontos de fidelidade.
            </p>
            <input
              type="tel"
              placeholder="Ex: 841234567"
              value={telefone}
              onChange={e => handleBuscarPontos(e.target.value)}
              style={{ width: '100%', marginBottom: '10px' }}
            />
            {pontosFidelidade !== null && (
              <div style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', marginTop: '10px' }}>
                ⭐ Tens <strong>{pontosFidelidade}</strong> pontos de fidelidade nesta lanchonete!
              </div>
            )}
            {lanchonete?.fidelidadeActiva && !pontosFidelidade && (
              <div style={{ fontSize: '0.9em', color: 'var(--primary)', marginTop: '5px', fontWeight: '500' }}>
                ⭐ Acumula pontos neste pedido!
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ClipboardList size={20} /> Observações (opcional)
            </h2>
            <textarea
              placeholder="Ex: Sem cebola, bem passado, etc."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows="3"
            />
          </div>

          <button
            type="submit"
            className="btn btn-success btn-lg btn-block"
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {loading ? (
              <span>⏳ A processar...</span>
            ) : (
              <span><CheckCircle size={20} style={{ verticalAlign: 'middle', marginRight: '8px' }} /> Confirmar Pedido</span>
            )}
          </button>
      </form>
    </div>
  );
}

export default Resumo;
