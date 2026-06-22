import { useState, useEffect } from 'react';
import { buscarUsuariosSaaS, alterarStatusUsuarioSaaS } from '../../services/api';
import Layout from '../../components/Layout';

function SaaSUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function carregarUsuarios() {
    try {
      setErro(null);
      const res = await buscarUsuariosSaaS();
      setUsuarios(res.usuarios);
    } catch (err) {
      setErro('Erro ao carregar utilizadores');
    } finally {
      setLoading(false);
    }
  }

  const toggleStatus = async (usuario) => {
    try {
      setProcessingId(usuario.id);
      await alterarStatusUsuarioSaaS(usuario.id, !usuario.activo);
      setUsuarios(prev => prev.map(u => u.id === usuario.id ? { ...u, activo: !u.activo } : u));
    } catch (err) {
      alert('Erro ao alterar status do utilizador');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <Layout><div className="loading-container">A carregar utilizadores...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <h1>👥 Gestão Global de Utilizadores</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Controlo total de acessos de todos os administradores e funcionários das lanchonetes.</p>
        
        {erro && <div className="error-message">{erro}</div>}

        <div style={{ marginTop: '30px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'var(--bg-card)', borderRadius: '12px', overflow: 'hidden' }}>
            <thead style={{ backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
              <tr>
                <th style={{ padding: '15px' }}>ID</th>
                <th style={{ padding: '15px' }}>Nome</th>
                <th style={{ padding: '15px' }}>Email</th>
                <th style={{ padding: '15px' }}>Role</th>
                <th style={{ padding: '15px' }}>Lanchonete (Tenant)</th>
                <th style={{ padding: '15px' }}>Status</th>
                <th style={{ padding: '15px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '15px' }}>{u.id}</td>
                  <td style={{ padding: '15px', fontWeight: 'bold' }}>{u.nome}</td>
                  <td style={{ padding: '15px' }}>{u.email}</td>
                  <td style={{ padding: '15px' }}>
                    <span className="badge badge-secondary">{u.role}</span>
                  </td>
                  <td style={{ padding: '15px' }}>{u.lanchonete?.nome || 'Nenhuma (SuperAdmin)'}</td>
                  <td style={{ padding: '15px' }}>
                    <span className={`badge ${u.activo ? 'badge-success' : 'badge-danger'}`}>
                      {u.activo ? 'Activo' : 'Bloqueado'}
                    </span>
                  </td>
                  <td style={{ padding: '15px' }}>
                    {u.role !== 'SUPERADMIN' && (
                      <button 
                        className={`btn btn-sm ${u.activo ? 'btn-danger' : 'btn-success'}`}
                        onClick={() => toggleStatus(u)}
                        disabled={processingId === u.id}
                      >
                        {processingId === u.id ? 'Aguarde...' : (u.activo ? 'Bloquear' : 'Activar')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {usuarios.length === 0 && (
                <tr><td colSpan="7" style={{ padding: '20px', textAlign: 'center' }}>Nenhum utilizador encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

export default SaaSUsuarios;
