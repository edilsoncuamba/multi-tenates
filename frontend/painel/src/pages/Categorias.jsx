import { useState, useEffect } from 'react';
import { Tags, Plus, Edit2, Trash2 } from 'lucide-react';
import { buscarCategorias, criarCategoria, atualizarCategoria, removerCategoria } from '../services/api';
import Layout from '../components/Layout';
import '../styles/Modal.css';

function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ id: null, nome: '', ordem: 0, activa: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    carregarCategorias();
  }, []);

  async function carregarCategorias() {
    try {
      setErro(null);
      const dados = await buscarCategorias();
      setCategorias(dados);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar categorias');
    } finally {
      setLoading(false);
    }
  }

  const handleOpenModal = (categoria = null) => {
    if (categoria) {
      setFormData({ id: categoria.id, nome: categoria.nome, ordem: categoria.ordem, activa: categoria.activa });
    } else {
      setFormData({ id: null, nome: '', ordem: categorias.length + 1, activa: true });
    }
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (formData.id) {
        await atualizarCategoria(formData.id, formData);
      } else {
        await criarCategoria(formData);
      }
      setIsModalOpen(false);
      carregarCategorias();
    } catch (err) {
      alert(err.message || 'Erro ao salvar categoria');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja apagar esta categoria? Todos os produtos devem ser movidos antes.')) {
      try {
        await removerCategoria(id);
        carregarCategorias();
      } catch (err) {
        alert(err.response?.data?.erro || err.message || 'Erro ao apagar categoria');
      }
    }
  };

  if (loading) return <Layout><div className="loading-container">A carregar...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Tags size={28} /> Gerir Categorias do Cardápio
          </h1>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>+ Nova Categoria</button>
        </div>

        {erro && <div className="error-message">{erro}</div>}

        <div style={{ marginTop: '20px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'var(--bg-card)', borderRadius: '12px', overflow: 'hidden' }}>
            <thead style={{ backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
              <tr>
                <th style={{ padding: '15px' }}>ID</th>
                <th style={{ padding: '15px' }}>Ordem</th>
                <th style={{ padding: '15px' }}>Nome</th>
                <th style={{ padding: '15px' }}>Status</th>
                <th style={{ padding: '15px', textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {categorias.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Nenhuma categoria encontrada. Crie a primeira!
                  </td>
                </tr>
              ) : categorias.map(cat => (
                <tr key={cat.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '15px' }}>{cat.id}</td>
                  <td style={{ padding: '15px' }}>{cat.ordem}</td>
                  <td style={{ padding: '15px', fontWeight: 'bold' }}>{cat.nome}</td>
                  <td style={{ padding: '15px' }}>
                    <span className={`badge ${cat.activa ? 'badge-success' : 'badge-danger'}`}>
                      {cat.activa ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  <td style={{ padding: '15px', textAlign: 'right' }}>
                    <button className="btn btn-secondary btn-sm" style={{ marginRight: '5px' }} onClick={() => handleOpenModal(cat)}>Editar</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h2>{formData.id ? 'Editar Categoria' : 'Criar Categoria'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Nome da Categoria *</label>
                  <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required className="input" placeholder="Ex: Bebidas Quentes" />
                </div>

                <div className="form-group">
                  <label>Ordem de Apresentação</label>
                  <input type="number" name="ordem" value={formData.ordem} onChange={handleInputChange} className="input" />
                  <small style={{ color: 'var(--text-tertiary)' }}>Categorias com ordem menor aparecem primeiro.</small>
                </div>

                <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <input type="checkbox" name="activa" checked={formData.activa} onChange={handleInputChange} id="checkActiva" style={{ width: 'auto', marginRight: '10px' }} />
                  <label htmlFor="checkActiva" style={{ margin: 0 }}>Ativa (Visível no cardápio)</label>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'A salvar...' : 'Salvar Categoria'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Categorias;
