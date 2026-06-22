import { useState } from 'react';
import Layout from '../../components/Layout';
import { Edit2, Save, X, Check } from 'lucide-react';

function SaaSPlanos() {
  const [planos, setPlanos] = useState([
    { 
      id: 'basico', 
      nome: 'Plano Básico', 
      precoMensal: 1000, 
      descricao: 'Ideal para Lanchonetes a começar',
      limitePedidos: 500,
      limiteUsuarios: 2,
      suporte: 'Email',
      features: ['Cardápio Digital', 'Receção de Pedidos', 'QR Code']
    },
    { 
      id: 'premium', 
      nome: 'Plano Premium', 
      precoMensal: 2500, 
      descricao: 'Para negócios em expansão',
      limitePedidos: 'Ilimitado',
      limiteUsuarios: 'Ilimitado',
      suporte: 'Prioritário (WhatsApp)',
      features: ['Tudo do Básico', 'Métricas Avançadas', 'Gestão de Fila Inteligente']
    }
  ]);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const startEditing = (plano) => {
    setEditingId(plano.id);
    setEditForm({ ...plano });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const saveEditing = () => {
    setPlanos(planos.map(p => p.id === editingId ? editForm : p));
    setEditingId(null);
    setEditForm(null);
    alert('As alterações ao plano foram guardadas com sucesso.');
  };

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1>📦 Gestão de Planos do SaaS</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)' }}>Configuração dos planos disponíveis para as Lanchonetes (Tenants) na plataforma.</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px', marginTop: '30px' }}>
          {planos.map(plano => (
            <div key={plano.id} className="card" style={{ padding: '30px', position: 'relative', borderTop: plano.id === 'premium' ? '4px solid #8b5cf6' : '4px solid #10b981' }}>
              
              {editingId === plano.id ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0 }}>A Editar: {plano.nome}</h2>
                  </div>
                  <div>
                    <label>Nome do Plano</label>
                    <input type="text" className="input" value={editForm.nome} onChange={e => setEditForm({...editForm, nome: e.target.value})} />
                  </div>
                  <div>
                    <label>Preço Mensal (MT)</label>
                    <input type="number" className="input" value={editForm.precoMensal} onChange={e => setEditForm({...editForm, precoMensal: Number(e.target.value)})} />
                  </div>
                  <div>
                    <label>Descrição</label>
                    <input type="text" className="input" value={editForm.descricao} onChange={e => setEditForm({...editForm, descricao: e.target.value})} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label>Limite de Pedidos</label>
                      <input type="text" className="input" value={editForm.limitePedidos} onChange={e => setEditForm({...editForm, limitePedidos: e.target.value})} />
                    </div>
                    <div>
                      <label>Limite Utilizadores</label>
                      <input type="text" className="input" value={editForm.limiteUsuarios} onChange={e => setEditForm({...editForm, limiteUsuarios: e.target.value})} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button className="btn btn-secondary" onClick={cancelEditing} style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '5px' }}><X size={16} /> Cancelar</button>
                    <button className="btn btn-primary" onClick={saveEditing} style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '5px' }}><Save size={16} /> Guardar</button>
                  </div>
                </div>
              ) : (
                <>
                  <button 
                    onClick={() => startEditing(plano)}
                    style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  >
                    <Edit2 size={20} />
                  </button>
                  <h2 style={{ fontSize: '24px', margin: '0 0 5px 0' }}>{plano.nome}</h2>
                  <p style={{ color: 'var(--text-tertiary)', margin: '0 0 20px 0' }}>{plano.descricao}</p>
                  
                  <div style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '30px' }}>
                    {plano.precoMensal} <span style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>MT / mês</span>
                  </div>

                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Check size={18} color="#10b981" /> <strong>Pedidos:</strong> {plano.limitePedidos}
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Check size={18} color="#10b981" /> <strong>Utilizadores:</strong> {plano.limiteUsuarios}
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Check size={18} color="#10b981" /> <strong>Suporte:</strong> {plano.suporte}
                    </li>
                    <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
                    {plano.features.map((feature, idx) => (
                      <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)' }}>
                        <Check size={16} color="var(--primary-color)" /> {feature}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export default SaaSPlanos;
