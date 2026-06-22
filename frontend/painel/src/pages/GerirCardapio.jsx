import { useState, useEffect } from 'react';
import { 
  buscarCardapioCompleto, 
  adicionarProduto, 
  editarProduto, 
  removerProduto,
  buscarCategorias
} from '../services/api';
import Layout from '../components/Layout';
import { MenuSquare } from 'lucide-react';
import ImageUploader from '../components/ImageUploader';

function GerirCardapio() {
  const [produtos, setProdutos] = useState([]);
  const [categoriasLista, setCategoriasLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  
  const [modalAberto, setModalAberto] = useState(false);
  const [produtoEmEdicao, setProdutoEmEdicao] = useState(null);
  const [salvando, setSalvando] = useState(false);
  
  const [form, setForm] = useState({
    nome: '',
    descricao: '',
    preco: '',
    categoriaId: '',
    emoji: '',
    disponivel: true,
    ordem: 0,
    recomendacoes: '',
    imagemUrl: '',
    estoque: ''
  });

  useEffect(() => {
    carregarCardapio();
  }, []);

  async function carregarCardapio() {
    try {
      setLoading(true);
      const [dados, cats] = await Promise.all([
        buscarCardapioCompleto(),
        buscarCategorias()
      ]);
      setProdutos(dados.produtos);
      setCategoriasLista(cats);
      setErro(null);
    } catch (err) {
      setErro('Erro ao carregar cardápio: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function abrirModalNovo() {
    setProdutoEmEdicao(null);
    setForm({
      nome: '',
      descricao: '',
      preco: '',
      categoriaId: categoriasLista.length > 0 ? categoriasLista[0].id : '',
      emoji: '',
      disponivel: true,
      ordem: 0,
      recomendacoes: '',
      imagemUrl: '',
      estoque: ''
    });
    setModalAberto(true);
  }

  function abrirModalEditar(produto) {
    setProdutoEmEdicao(produto);
    setForm({
      nome: produto.nome,
      descricao: produto.descricao || '',
      preco: produto.preco,
      categoriaId: produto.categoriaId || '',
      emoji: produto.emoji || '',
      disponivel: produto.disponivel,
      ordem: produto.ordem || 0,
      recomendacoes: produto.recomendacoes || '',
      imagemUrl: produto.imagemUrl || '',
      estoque: produto.estoque !== null ? produto.estoque : ''
    });
    setModalAberto(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSalvando(true);
      if (produtoEmEdicao) {
        await editarProduto(produtoEmEdicao.id, form);
      } else {
        await adicionarProduto(form);
      }
      setModalAberto(false);
      carregarCardapio();
    } catch (err) {
      alert('Erro ao salvar produto: ' + err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function handleRemover(id) {
    if (!window.confirm('Tens a certeza que queres remover este produto? O produto deixará de aparecer para os clientes.')) {
      return;
    }
    try {
      await removerProduto(id);
      carregarCardapio();
    } catch (err) {
      alert('Erro ao remover produto: ' + err.message);
    }
  }

  if (loading && produtos.length === 0) return <div className="loading-container"><div className="spinner"></div><p>A carregar cardápio...</p></div>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><MenuSquare size={28} /> Gestão de Cardápio</h1>
          <button className="btn btn-primary" onClick={abrirModalNovo}>+ Novo Produto</button>
        </div>

      {erro && <div className="error-message">{erro}</div>}

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--gray-200)' }}>
              <th style={{ padding: '12px' }}>Produto</th>
              <th style={{ padding: '12px' }}>Categoria</th>
              <th style={{ padding: '12px' }}>Preço</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {produtos.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                <td style={{ padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {p.imagemUrl && (
                      <img src={p.imagemUrl} alt={p.nome} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '8px' }} />
                    )}
                    <div>
                      <strong>{p.emoji} {p.nome}</strong>
                      {p.descricao && <div style={{ fontSize: '12px', color: 'var(--gray-500)' }}>{p.descricao}</div>}
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px', textTransform: 'capitalize' }}>{p.categoria?.nome || 'Sem categoria'}</td>
                <td style={{ padding: '12px' }}>{Number(p.preco).toFixed(2)} MT</td>
                <td style={{ padding: '12px' }}>
                  <span className={`badge ${p.disponivel ? 'badge-success' : 'badge-danger'}`}>
                    {p.disponivel ? 'Disponível' : 'Indisponível'}
                  </span>
                  {p.estoque !== null && (
                    <div style={{ fontSize: '12px', marginTop: '4px', color: p.estoque <= 0 ? 'var(--danger-color)' : 'var(--text-secondary)' }}>
                      Stock: {p.estoque}
                    </div>
                  )}
                </td>
                <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => abrirModalEditar(p)}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleRemover(p.id)}>Remover</button>
                </td>
              </tr>
            ))}
            {produtos.length === 0 && (
              <tr>
                <td colSpan="5" className="empty-state">Nenhum produto cadastrado.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Formulário */}
      {modalAberto && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 1000
        }}>
          <div className="card fade-in-up" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '16px' }}>{produtoEmEdicao ? 'Editar Produto' : 'Novo Produto'}</h3>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label>Nome do Produto *</label>
                <input required value={form.nome} onChange={e => setForm({...form, nome: e.target.value})} />
              </div>
              
              <div className="form-group">
                <label>Descrição</label>
                <input value={form.descricao} onChange={e => setForm({...form, descricao: e.target.value})} placeholder="Ex: Hambúrguer, queijo, alface..." />
              </div>
              
              <div style={{ display: 'flex', gap: '16px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Preço (MT) *</label>
                  <input type="number" step="0.01" required value={form.preco} onChange={e => setForm({...form, preco: e.target.value})} />
                </div>
                
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Categoria *</label>
                  <select required value={form.categoriaId} onChange={e => setForm({...form, categoriaId: e.target.value})}>
                    <option value="">Selecione...</option>
                    {categoriasLista.map(c => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '16px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Emoji (ícone)</label>
                  <input value={form.emoji} onChange={e => setForm({...form, emoji: e.target.value})} placeholder="🍔" />
                </div>
                
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Recomendações (Up-sell)</label>
                  <input value={form.recomendacoes} onChange={e => setForm({...form, recomendacoes: e.target.value})} placeholder="Ex: Queijo extra, Batata frita" title="Produtos sugeridos quando este for escolhido" />
                </div>
              </div>
              
              <ImageUploader 
                label="Foto do Produto" 
                value={form.imagemUrl} 
                onChange={url => setForm({...form, imagemUrl: url})} 
                placeholder="https://exemplo.com/hamburguer.jpg"
              />
              
              <div style={{ display: 'flex', gap: '16px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Ordem na lista</label>
                  <input type="number" value={form.ordem} onChange={e => setForm({...form, ordem: e.target.value})} />
                </div>
                
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Stock (Opcional)</label>
                  <input type="number" value={form.estoque} onChange={e => setForm({...form, estoque: e.target.value})} placeholder="Vazio = Ilimitado" title="Deixe vazio se não quiser controlar o stock" />
                </div>
              </div>
              
              <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" id="disponivel" checked={form.disponivel} onChange={e => setForm({...form, disponivel: e.target.checked})} style={{ width: 'auto' }} />
                <label htmlFor="disponivel" style={{ margin: 0, cursor: 'pointer' }}>Produto Disponível para Venda</label>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', borderTop: '1px solid var(--gray-200)', paddingTop: '16px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalAberto(false)} disabled={salvando}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={salvando}>{salvando ? 'A salvar...' : 'Salvar Produto'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </Layout>
  );
}

export default GerirCardapio;
