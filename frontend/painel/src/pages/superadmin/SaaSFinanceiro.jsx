import { useState, useEffect } from 'react';
import { buscarFinanceiroSaaS } from '../../services/api';
import Layout from '../../components/Layout';
import { DollarSign, FileText, Download } from 'lucide-react';

function SaaSFinanceiro() {
  const [financas, setFinancas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    carregarFinanceiro();
  }, []);

  async function carregarFinanceiro() {
    try {
      setErro(null);
      const res = await buscarFinanceiroSaaS();
      setFinancas(res);
    } catch (err) {
      setErro('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
      setLoading(false);
    }
  }

  const exportarCSV = () => {
    if (!financas || !financas.historico) {
      alert('Não há dados para exportar.');
      return;
    }
    
    const headers = ['ID da Fatura,Lanchonete,Data de Pagamento,Valor Pago (MT)'];
    const rows = financas.historico.map(f => {
      const data = new Date(f.data).toLocaleDateString();
      return `"${f.id}","${f.lanchonete}","${data}",${f.valor}`;
    });
    
    const csvContent = headers.concat(rows).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio_financeiro_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <Layout><div className="loading-container">A carregar finanças...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h1 style={{ margin: 0 }}>💰 Gestão Financeira do SaaS</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '5px' }}>Acompanhe a receita recorrente (MRR) gerada pelas subscrições ativas.</p>
          </div>
          <button className="btn btn-primary" onClick={exportarCSV} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Download size={18} /> Exportar CSV
          </button>
        </div>
        
        {erro && <div className="error-message">{erro}</div>}

        {financas && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', marginTop: '20px', marginBottom: '30px' }}>
              <div className="card" style={{ padding: '30px', display: 'flex', alignItems: 'center', gap: '20px', background: '#ffffff', color: '#000000', border: '1px solid var(--border)', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                <div style={{ padding: '20px', backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: '50%' }}>
                  <DollarSign size={40} color="#000000" />
                </div>
                <div>
                  <div style={{ fontSize: '18px', opacity: 0.9 }}>MRR (Receita Mensal Recorrente)</div>
                  <div style={{ fontSize: '48px', fontWeight: 'bold' }}>{financas.mrr.toFixed(2)} MT</div>
                  <div style={{ fontSize: '14px', opacity: 0.8 }}>Valor estimado de todas as subscrições pagas.</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <h2>Subscrições Actuais</h2>
                <div style={{ marginTop: '15px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'var(--bg-card)', borderRadius: '12px', overflow: 'hidden' }}>
                    <thead style={{ backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
                      <tr>
                        <th style={{ padding: '15px' }}>Lanchonete</th>
                        <th style={{ padding: '15px' }}>Plano</th>
                        <th style={{ padding: '15px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financas.subscricoes.map(sub => (
                        <tr key={sub.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '15px', fontWeight: 'bold' }}>{sub.lanchonete?.nome || `Tenant ${sub.lanchoneteId}`}</td>
                          <td style={{ padding: '15px', textTransform: 'capitalize' }}>{sub.plano}</td>
                          <td style={{ padding: '15px' }}>
                            <span className={`badge ${sub.status === 'activa' ? 'badge-success' : sub.status === 'suspensa' ? 'badge-warning' : 'badge-danger'}`}>
                              {sub.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {financas.subscricoes.length === 0 && (
                        <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center' }}>Nenhuma subscrição encontrada.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h2>Faturas / Recebimentos (Simulação)</h2>
                <div style={{ marginTop: '15px', backgroundColor: 'var(--bg-card)', borderRadius: '12px', padding: '20px' }}>
                  {financas.historico.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>Sem histórico de pagamentos.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {financas.historico.map(f => (
                        <li key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 0', borderBottom: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <div style={{ padding: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success-color)', borderRadius: '8px' }}>
                              <FileText size={20} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 'bold' }}>{f.lanchonete}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{new Date(f.data).toLocaleDateString()} • {f.id}</div>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 'bold', color: '#000000' }}>+{f.valor.toFixed(2)} MT</div>
                            <div className="badge badge-success" style={{ fontSize: '10px' }}>Pago</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

export default SaaSFinanceiro;
