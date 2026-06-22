import { useState, useEffect } from 'react';
import { buscarSistemaSaaS } from '../../services/api';
import Layout from '../../components/Layout';
import { Server, Database, Activity, Cpu, Wifi } from 'lucide-react';

function SaaSSistema() {
  const [metricas, setMetricas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    carregarMetricas();
    const interval = setInterval(carregarMetricas, 10000); // Atualiza a cada 10s
    return () => clearInterval(interval);
  }, []);

  async function carregarMetricas() {
    try {
      const res = await buscarSistemaSaaS();
      setMetricas(res);
      setErro(null);
    } catch (err) {
      setErro('Erro ao carregar métricas de sistema');
    } finally {
      setLoading(false);
    }
  }

  const formatUptime = (segundos) => {
    const d = Math.floor(segundos / (3600*24));
    const h = Math.floor(segundos % (3600*24) / 3600);
    const m = Math.floor(segundos % 3600 / 60);
    const s = Math.floor(segundos % 60);
    
    return `${d}d ${h}h ${m}m ${s}s`;
  };

  const formatBytes = (bytes) => {
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  };

  if (loading && !metricas) return <Layout><div className="loading-container">A analisar servidores...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>⚙️ Monitorização do Sistema</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Métricas de saúde e performance dos servidores e base de dados.</p>
          </div>
          <div className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 15px', fontSize: '14px' }}>
            <span style={{ width: '10px', height: '10px', backgroundColor: 'white', borderRadius: '50%', display: 'inline-block', animation: 'pulse 2s infinite' }}></span>
            Em tempo real
          </div>
        </div>
        
        {erro && <div className="error-message">{erro}</div>}

        {metricas && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginTop: '30px' }}>
            
            <div className="card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ padding: '15px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary-color)', borderRadius: '12px' }}>
                  <Server size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Status do Servidor API</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>Online</div>
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '15px', borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Uptime</div>
                <div style={{ fontWeight: '500' }}>{formatUptime(metricas.uptime)}</div>
              </div>
            </div>

            <div className="card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ padding: '15px', backgroundColor: metricas.dbStatus === 'ok' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: metricas.dbStatus === 'ok' ? 'var(--success-color)' : 'var(--danger-color)', borderRadius: '12px' }}>
                  <Database size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Base de Dados</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                    {metricas.dbStatus === 'ok' ? 'Conectada (OK)' : 'Falha na Conexão'}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '15px', borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Conexões Activas (Pool)</div>
                <div style={{ fontWeight: '500' }}>Normal</div>
              </div>
            </div>

            <div className="card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ padding: '15px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning-color)', borderRadius: '12px' }}>
                  <Wifi size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>WebSockets (Socket.io)</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{metricas.socketsConnected}</div>
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '15px', borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Clientes em tempo real conectados</div>
              </div>
            </div>

            <div className="card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ padding: '15px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', borderRadius: '12px' }}>
                  <Cpu size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Recursos do Sistema</div>
                  <div style={{ fontSize: '16px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '150px' }} title={metricas.cpu}>
                    {metricas.cpu}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '15px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Memória Usada (Node)</div>
                  <div style={{ fontWeight: '500' }}>{formatBytes(metricas.memoria.usoProcesso)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Versão Node</div>
                  <div style={{ fontWeight: '500' }}>{metricas.nodeVersion}</div>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(255, 255, 255, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 255, 255, 0); }
        }
      `}</style>
    </Layout>
  );
}

export default SaaSSistema;
