import { useState, useEffect } from 'react';
import { buscarLanchonetes, criarLanchonete, editarSubscricao } from '../../services/api';
import Layout from '../../components/Layout';
import '../../styles/Modal.css'; // Opcional, se houver um CSS global de modal

function Lanchonetes() {
  const [lanchonetes, setLanchonetes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  
  // Estado do Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    nome: '', slug: '', adminNome: '', adminEmail: '', adminSenha: '', plano: 'basico'
  });
  const [saving, setSaving] = useState(false);

  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [lojaSelecionada, setLojaSelecionada] = useState(null);
  const [subFormData, setSubFormData] = useState({ status: 'activa', plano: 'basico' });

  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  useEffect(() => {
    carregarLanchonetes();
  }, []);

  async function carregarLanchonetes() {
    try {
      setErro(null);
      const dados = await buscarLanchonetes();
      setLanchonetes(dados.lanchonetes || []);
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Auto-gerar slug a partir do nome
    if (name === 'nome' && formData.slug === '') {
      const autoSlug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      setFormData(prev => ({ ...prev, slug: autoSlug }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await criarLanchonete(formData);
      setIsModalOpen(false);
      setFormData({ nome: '', slug: '', adminNome: '', adminEmail: '', adminSenha: '', plano: 'basico' });
      carregarLanchonetes(); // Recarregar lista
    } catch (err) {
      alert(err.message || 'Erro ao criar lanchonete');
    } finally {
      setSaving(false);
    }
  };

  const openSubModal = (loja) => {
    setLojaSelecionada(loja);
    const sub = loja.subscricoes && loja.subscricoes.length > 0 ? loja.subscricoes[0] : null;
    setSubFormData({
      status: sub ? sub.status : 'activa',
      plano: sub ? sub.plano : 'basico'
    });
    setIsSubModalOpen(true);
  };

  const handleSubSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await editarSubscricao(lojaSelecionada.id, subFormData);
      setIsSubModalOpen(false);
      carregarLanchonetes();
    } catch (err) {
      alert(err.message || 'Erro ao atualizar subscrição');
    } finally {
      setSaving(false);
    }
  };

  const openDetailsModal = (loja) => {
    setLojaSelecionada(loja);
    setIsDetailsModalOpen(true);
  };

  if (loading) return <Layout><div className="loading-container">A carregar...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>🏢 Gestão de Lanchonetes (SaaS)</h1>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>+ Nova Lanchonete</button>
        </div>
        
        {erro && <div className="error-message">{erro}</div>}

        <div style={{ marginTop: '30px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'var(--bg-card)', borderRadius: '12px', overflow: 'hidden' }}>
            <thead style={{ backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
              <tr>
                <th style={{ padding: '15px' }}>ID</th>
                <th style={{ padding: '15px' }}>Lanchonete</th>
                <th style={{ padding: '15px' }}>URL (Slug)</th>
                <th style={{ padding: '15px' }}>Pedidos</th>
                <th style={{ padding: '15px' }}>Utilizadores</th>
                <th style={{ padding: '15px' }}>Subscrição</th>
                <th style={{ padding: '15px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lanchonetes.map(loja => (
                <tr key={loja.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '15px' }}>{loja.id}</td>
                  <td style={{ padding: '15px', fontWeight: 'bold' }}>{loja.nome}</td>
                  <td style={{ padding: '15px' }}><a href={`http://localhost:5173/${loja.slug}`} target="_blank" rel="noreferrer">/{loja.slug}</a></td>
                  <td style={{ padding: '15px' }}>{loja._count?.pedidos || 0}</td>
                  <td style={{ padding: '15px' }}>{loja._count?.usuarios || 0}</td>
                  <td style={{ padding: '15px' }}>
                    {loja.subscricoes && loja.subscricoes.length > 0 ? (
                      <span className={`badge ${loja.subscricoes[0].status === 'activa' ? 'badge-success' : 'badge-danger'}`}>
                        {loja.subscricoes[0].status}
                      </span>
                    ) : (
                      <span className="badge badge-secondary">Nenhuma</span>
                    )}
                  </td>
                  <td style={{ padding: '15px' }}>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openSubModal(loja)}>
                        Plano
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => openDetailsModal(loja)} style={{ backgroundColor: '#10b981', border: 'none' }}>
                        Detalhes
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {isModalOpen && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', width: '500px', maxWidth: '90%' }}>
              <h2 style={{ marginTop: 0 }}>Criar Nova Lanchonete</h2>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Nome da Lanchonete *</label>
                  <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required className="input" />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Slug (URL) *</label>
                  <input type="text" name="slug" value={formData.slug} onChange={handleInputChange} required className="input" />
                  <small style={{ color: 'var(--text-tertiary)' }}>A loja ficará acessível em: /slug</small>
                </div>
                
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
                <h3 style={{ margin: 0, fontSize: '1.1em' }}>Conta de Administrador</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Nome do Admin</label>
                  <input type="text" name="adminNome" value={formData.adminNome} onChange={handleInputChange} className="input" />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Email do Admin *</label>
                  <input type="email" name="adminEmail" value={formData.adminEmail} onChange={handleInputChange} required className="input" />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Senha do Admin *</label>
                  <input type="password" name="adminSenha" value={formData.adminSenha} onChange={handleInputChange} required className="input" minLength="6" />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'A criar...' : 'Criar Lanchonete'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {isSubModalOpen && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', width: '400px', maxWidth: '90%' }}>
              <h2 style={{ marginTop: 0 }}>Gerir Plano / Subscrição</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Loja: <strong>{lojaSelecionada?.nome}</strong></p>
              
              <form onSubmit={handleSubSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Status da Subscrição</label>
                  <select 
                    value={subFormData.status} 
                    onChange={e => setSubFormData(prev => ({...prev, status: e.target.value}))}
                    className="input"
                  >
                    <option value="activa">Activa (Acesso Liberado)</option>
                    <option value="expirada">Expirada (Acesso Bloqueado)</option>
                    <option value="suspensa">Suspensa (Acesso Bloqueado)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label>Plano</label>
                  <select 
                    value={subFormData.plano} 
                    onChange={e => setSubFormData(prev => ({...prev, plano: e.target.value}))}
                    className="input"
                  >
                    <option value="basico">Básico</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsSubModalOpen(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'A salvar...' : 'Guardar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {isDetailsModalOpen && lojaSelecionada && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', width: '500px', maxWidth: '90%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ margin: 0 }}>Detalhes da Lanchonete</h2>
                <button className="btn btn-secondary btn-sm" onClick={() => setIsDetailsModalOpen(false)}>X</button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px' }}>
                  <strong>{lojaSelecionada.nome}</strong>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>ID: {lojaSelecionada.id} | Criado em: {new Date(lojaSelecionada.criadoEm).toLocaleDateString()}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{ border: '1px solid var(--border)', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Total Pedidos</div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{lojaSelecionada._count?.pedidos || 0}</div>
                  </div>
                  <div style={{ border: '1px solid var(--border)', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Total Utilizadores</div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{lojaSelecionada._count?.usuarios || 0}</div>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '16px', margin: '10px 0' }}>Funcionalidades (Módulos)</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <span className={`badge ${lojaSelecionada.fidelidadeActiva ? 'badge-success' : 'badge-secondary'}`}>
                        {lojaSelecionada.fidelidadeActiva ? 'Ativo' : 'Inativo'}
                      </span>
                      Fidelidade
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <span className={`badge ${lojaSelecionada.permiteDelivery ? 'badge-success' : 'badge-secondary'}`}>
                        {lojaSelecionada.permiteDelivery ? 'Ativo' : 'Inativo'}
                      </span>
                      Delivery
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <span className={`badge ${lojaSelecionada.permiteTakeaway ? 'badge-success' : 'badge-secondary'}`}>
                        {lojaSelecionada.permiteTakeaway ? 'Ativo' : 'Inativo'}
                      </span>
                      Takeaway
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <span className="badge badge-info">{lojaSelecionada.taxaEntregaBase || 0} MT</span>
                      Taxa Delivery
                    </div>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '16px', margin: '10px 0' }}>Informação da Subscrição Atual</h3>
                  {lojaSelecionada.subscricoes && lojaSelecionada.subscricoes.length > 0 ? (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      <li style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <strong>Plano:</strong> <span style={{ textTransform: 'capitalize' }}>{lojaSelecionada.subscricoes[0].plano}</span>
                      </li>
                      <li style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <strong>Status:</strong> <span className={`badge ${lojaSelecionada.subscricoes[0].status === 'activa' ? 'badge-success' : 'badge-danger'}`}>{lojaSelecionada.subscricoes[0].status}</span>
                      </li>
                      <li style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <strong>Início:</strong> {new Date(lojaSelecionada.subscricoes[0].dataInicio || lojaSelecionada.criadoEm).toLocaleDateString()}
                      </li>
                    </ul>
                  ) : (
                    <p style={{ color: 'var(--text-secondary)' }}>Esta lanchonete não possui nenhuma subscrição registada.</p>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                  <button className="btn btn-secondary" onClick={() => setIsDetailsModalOpen(false)}>Fechar</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Lanchonetes;
