import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { buscarPerfilLanchonete, atualizarPerfilLanchonete } from '../services/api';
import Layout from '../components/Layout';
import {
  Copy, CheckCircle, Download, Share2,
  Edit2, Save, X, Upload, Store,
  ShoppingBag, Users, Package, Calendar,
  AlertTriangle, Shield, Star
} from 'lucide-react';
import ImageUploader from '../components/ImageUploader';

const PLANO_INFO = {
  basico: {
    label: 'Básico',
    cor: '#10b981',
    bg: 'rgba(16,185,129,0.1)',
    icone: <Store size={18} />,
    features: ['Cardápio Digital', 'Receção de Pedidos', 'QR Code Único', 'Limite: 500 pedidos/mês', '2 Utilizadores'],
  },
  premium: {
    label: 'Premium',
    cor: '#8b5cf6',
    bg: 'rgba(139,92,246,0.1)',
    icone: <Star size={18} />,
    features: ['Tudo do Básico', 'Pedidos Ilimitados', 'Utilizadores Ilimitados', 'Relatórios Avançados', 'Suporte Prioritário'],
  },
};

function Perfil() {
  const { usuario } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [copiado, setCopiado] = useState('');

  // Estado de edição
  const [editando, setEditando] = useState(false);
  const [editForm, setEditForm] = useState({ 
    nome: '', 
    logoUrl: '', 
    corPrimaria: '',
    permiteDelivery: false,
    permiteTakeaway: false,
    taxaEntregaBase: 0
  });
  const [salvando, setSalvando] = useState(false);

  const clienteBaseUrl = window.location.origin.replace(':5174', ':5173');
  const slug = perfil?.lanchonete?.slug || usuario?.lanchonete?.slug;
  const linkDaLoja = slug ? `${clienteBaseUrl}/${slug}` : '';
  const qrUrl = linkDaLoja
    ? `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(linkDaLoja)}&color=1a1a2e&bgcolor=ffffff`
    : '';

  useEffect(() => {
    carregarPerfil();
  }, []);

  async function carregarPerfil() {
    try {
      setErro(null);
      const dados = await buscarPerfilLanchonete();
      setPerfil(dados);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  }

  const iniciarEdicao = () => {
    setEditForm({
      nome: perfil.lanchonete.nome || '',
      logoUrl: perfil.lanchonete.logoUrl || '',
      corPrimaria: perfil.lanchonete.corPrimaria || '#3b82f6',
      permiteDelivery: perfil.lanchonete.permiteDelivery || false,
      permiteTakeaway: perfil.lanchonete.permiteTakeaway || false,
      taxaEntregaBase: perfil.lanchonete.taxaEntregaBase || 0
    });
    setEditando(true);
  };

  const salvarEdicao = async () => {
    try {
      setSalvando(true);
      await atualizarPerfilLanchonete(editForm);
      await carregarPerfil();
      setEditando(false);
    } catch (err) {
      alert(err.message || 'Erro ao guardar alterações');
    } finally {
      setSalvando(false);
    }
  };

  const copiar = (texto, tipo) => {
    navigator.clipboard.writeText(texto);
    setCopiado(tipo);
    setTimeout(() => setCopiado(''), 2000);
  };

  const baixarQR = () => {
    fetch(qrUrl).then(r => r.blob()).then(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `qrcode-${slug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  };

  const partilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${perfil?.lanchonete?.nome} — Fazer Pedido`,
          text: `Faça o seu pedido aqui!`,
          url: linkDaLoja
        });
      } catch {}
    } else {
      copiar(linkDaLoja, 'link');
    }
  };

  const planoInfo = PLANO_INFO[perfil?.subscricao?.plano] || PLANO_INFO.basico;
  const percentUsado = perfil?.metricas?.limitePedidos
    ? Math.min(100, (perfil.metricas.pedidosMes / perfil.metricas.limitePedidos) * 100)
    : 0;
  const corBarra = percentUsado >= 100 ? '#ef4444' : percentUsado >= 80 ? '#f59e0b' : '#3b82f6';

  if (loading) return <Layout><div className="loading-container">A carregar perfil...</div></Layout>;
  if (erro) return <Layout><div style={{ padding: '24px' }}><div className="error-message">{erro}</div></div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '24px', maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Store size={32} color="var(--primary-color)" />
            <div>
              <h1 style={{ margin: 0 }}>Perfil da Lanchonete</h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>Gerir a sua loja, plano e QR Code.</p>
            </div>
          </div>
          {!editando ? (
            <button className="btn btn-secondary" onClick={iniciarEdicao}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Edit2 size={16} /> Editar Perfil
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-secondary" onClick={() => setEditando(false)}>
                <X size={16} />
              </button>
              <button className="btn btn-primary" onClick={salvarEdicao} disabled={salvando}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Save size={16} /> {salvando ? 'A guardar...' : 'Guardar'}
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>

          {/* COLUNA ESQUERDA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Card: Identidade */}
            <div className="card" style={{ padding: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Identidade da Loja
              </h3>

              {/* Logo */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '24px' }}>
                <div style={{
                  width: '80px', height: '80px', borderRadius: '16px', overflow: 'hidden',
                  backgroundColor: perfil?.lanchonete?.corPrimaria || 'var(--bg-secondary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, border: '2px solid var(--border)'
                }}>
                  {(editando ? editForm.logoUrl : perfil?.lanchonete?.logoUrl) ? (
                    <img
                      src={editando ? editForm.logoUrl : perfil.lanchonete.logoUrl}
                      alt="Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <Store size={32} color="var(--primary-color)" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  {editando ? (
                    <ImageUploader 
                      label="Logo da Loja" 
                      value={editForm.logoUrl} 
                      onChange={(url) => setEditForm(p => ({ ...p, logoUrl: url }))} 
                      placeholder="https://exemplo.com/logo.png"
                    />
                  ) : (
                    <>
                      <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>Logo da Loja</p>
                      <span style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>
                        {perfil?.lanchonete?.logoUrl ? 'Logo configurado' : 'Nenhum logo definido'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* ID */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>ID da Loja</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                  <span style={{
                    fontFamily: 'monospace', fontWeight: 'bold', fontSize: '22px',
                    color: 'var(--primary-color)', backgroundColor: 'rgba(59,130,246,0.1)',
                    padding: '6px 14px', borderRadius: '8px', flex: 1, textAlign: 'center'
                  }}>
                    #{perfil?.lanchonete?.id}
                  </span>
                  <button onClick={() => copiar(String(perfil.lanchonete.id), 'id')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                    {copiado === 'id' ? <CheckCircle size={18} color="#10b981" /> : <Copy size={18} />}
                  </button>
                </div>
              </div>

              {/* Nome */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Nome da Loja</label>
                {editando ? (
                  <input type="text" className="input" style={{ marginTop: '6px' }}
                    value={editForm.nome}
                    onChange={e => setEditForm(p => ({ ...p, nome: e.target.value }))} />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '18px', flex: 1 }}>{perfil?.lanchonete?.nome}</span>
                    <button onClick={() => copiar(perfil.lanchonete.nome, 'nome')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                      {copiado === 'nome' ? <CheckCircle size={18} color="#10b981" /> : <Copy size={18} />}
                    </button>
                  </div>
                )}
              </div>

              {/* Cor Primária */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Cor da Marca</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: editando ? editForm.corPrimaria : (perfil?.lanchonete?.corPrimaria || '#3b82f6'), border: '2px solid var(--border)', flexShrink: 0 }} />
                  {editando ? (
                    <input type="color" value={editForm.corPrimaria}
                      onChange={e => setEditForm(p => ({ ...p, corPrimaria: e.target.value }))}
                      style={{ height: '36px', padding: '2px', borderRadius: '6px', border: '1px solid var(--border)', cursor: 'pointer', flex: 1, backgroundColor: 'transparent' }} />
                  ) : (
                    <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                      {perfil?.lanchonete?.corPrimaria || '#3b82f6'}
                    </span>
                  )}
                </div>
              </div>

              {/* Slug */}
              <div>
                <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Slug (URL da Loja)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '14px', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '8px', flex: 1 }}>
                    /{perfil?.lanchonete?.slug}
                  </span>
                  <button onClick={() => copiar(perfil.lanchonete.slug, 'slug')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                    {copiado === 'slug' ? <CheckCircle size={18} color="#10b981" /> : <Copy size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Card: Configurações de Pedido (Delivery/Takeaway) */}
            <div className="card" style={{ padding: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Tipos de Pedido
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: editando ? 'pointer' : 'default' }}>
                  <input 
                    type="checkbox" 
                    checked={editando ? editForm.permiteTakeaway : perfil?.lanchonete?.permiteTakeaway}
                    onChange={e => setEditForm(p => ({ ...p, permiteTakeaway: e.target.checked }))}
                    disabled={!editando}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <span style={{ fontWeight: 'bold' }}>Takeaway (Levantar na loja)</span>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)' }}>Permite aos clientes fazer pedido para levar.</p>
                  </div>
                </label>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: editando ? 'pointer' : 'default' }}>
                    <input 
                      type="checkbox" 
                      checked={editando ? editForm.permiteDelivery : perfil?.lanchonete?.permiteDelivery}
                      onChange={e => setEditForm(p => ({ ...p, permiteDelivery: e.target.checked }))}
                      disabled={!editando}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <div>
                      <span style={{ fontWeight: 'bold' }}>Delivery (Entregas ao domicílio)</span>
                      <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)' }}>Permite aos clientes pedir para entregar em casa.</p>
                    </div>
                  </label>

                  {(editando ? editForm.permiteDelivery : perfil?.lanchonete?.permiteDelivery) && (
                    <div style={{ marginTop: '12px', paddingLeft: '28px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Taxa de Entrega Fixa (MT)</label>
                      {editando ? (
                        <input 
                          type="number" 
                          className="input" 
                          style={{ marginTop: '6px', maxWidth: '150px' }}
                          value={editForm.taxaEntregaBase}
                          onChange={e => setEditForm(p => ({ ...p, taxaEntregaBase: e.target.value }))} 
                        />
                      ) : (
                        <div style={{ marginTop: '6px', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                          {perfil?.lanchonete?.taxaEntregaBase} MT
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card: Plano */}
            <div className="card" style={{ padding: '24px', borderTop: `4px solid ${planoInfo.cor}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '13px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Plano & Subscrição
                </h3>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '4px 12px', borderRadius: '20px',
                  backgroundColor: planoInfo.bg, color: planoInfo.cor,
                  fontWeight: 'bold', fontSize: '13px'
                }}>
                  {planoInfo.icone} {planoInfo.label}
                </span>
              </div>

              {perfil?.subscricao ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>Status</div>
                      <span className={`badge ${perfil.subscricao.status === 'activa' ? 'badge-success' : 'badge-danger'}`}>
                        {perfil.subscricao.status}
                      </span>
                    </div>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>Início</div>
                      <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
                        {new Date(perfil.subscricao.dataInicio).toLocaleDateString('pt-PT')}
                      </div>
                    </div>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>Validade</div>
                      <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
                        {perfil.subscricao.dataFim
                          ? new Date(perfil.subscricao.dataFim).toLocaleDateString('pt-PT')
                          : '—'}
                      </div>
                    </div>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>ID Subscr.</div>
                      <div style={{ fontSize: '14px', fontFamily: 'monospace' }}>#{perfil.subscricao.id}</div>
                    </div>
                  </div>

                  {/* Barra de uso */}
                  {perfil.metricas.limitePedidos && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Pedidos este mês</span>
                        <span style={{ fontWeight: 'bold', color: corBarra }}>
                          {perfil.metricas.pedidosMes} / {perfil.metricas.limitePedidos}
                        </span>
                      </div>
                      <div style={{ height: '10px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${percentUsado}%`, backgroundColor: corBarra, transition: 'width 0.4s ease', borderRadius: '10px' }} />
                      </div>
                      {percentUsado >= 90 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '10px', padding: '8px 12px', backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: '8px', fontSize: '13px' }}>
                          <AlertTriangle size={14} /> Atenção: está quase a atingir o limite mensal.
                        </div>
                      )}
                      {perfil.metricas.limitePedidos === null && (
                        <div style={{ fontSize: '13px', color: '#10b981', marginTop: '8px' }}>✅ Pedidos ilimitados</div>
                      )}
                    </div>
                  )}

                  {!perfil.metricas.limitePedidos && (
                    <div style={{ fontSize: '13px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Shield size={14} /> Pedidos ilimitados no seu plano.
                    </div>
                  )}

                  {/* Features do plano */}
                  <div style={{ marginTop: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                    <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Incluído no seu plano:</p>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {planoInfo.features.map((f, i) => (
                        <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                          <CheckCircle size={14} color={planoInfo.cor} /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '20px 0' }}>
                  <AlertTriangle size={32} style={{ marginBottom: '8px' }} />
                  <p>Sem subscrição activa. Contacte o Administrador do SaaS.</p>
                </div>
              )}
            </div>

            {/* Card: Métricas */}
            <div className="card" style={{ padding: '24px' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Métricas da Loja
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {[
                  { label: 'Total Pedidos', value: perfil?.metricas?.totalPedidos ?? '—', icon: <ShoppingBag size={18} />, cor: '#3b82f6' },
                  { label: 'Utilizadores', value: perfil?.metricas?.totalUsuarios ?? '—', icon: <Users size={18} />, cor: '#8b5cf6' },
                  { label: 'Produtos', value: perfil?.metricas?.totalProdutos ?? '—', icon: <Package size={18} />, cor: '#10b981' },
                ].map((m, i) => (
                  <div key={i} style={{ textAlign: 'center', padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }}>
                    <div style={{ color: m.cor, marginBottom: '8px' }}>{m.icon}</div>
                    <div style={{ fontSize: '22px', fontWeight: 'bold' }}>{m.value}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '4px' }}>{m.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '12px', padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={16} style={{ color: 'var(--text-tertiary)' }} />
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Loja criada em: </span>
                  <strong style={{ fontSize: '13px' }}>
                    {perfil?.lanchonete?.criadoEm ? new Date(perfil.lanchonete.criadoEm).toLocaleDateString('pt-PT') : '—'}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA — QR Code + Link */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', position: 'sticky', top: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '13px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                QR Code da Loja
              </h3>

              {qrUrl ? (
                <div style={{
                  backgroundColor: 'white', padding: '20px', borderRadius: '20px',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                }}>
                  <img src={qrUrl} alt={`QR Code ${perfil?.lanchonete?.nome}`}
                    style={{ width: '240px', height: '240px', display: 'block' }} />
                </div>
              ) : (
                <div style={{ width: '240px', height: '240px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
                  Sem link configurado
                </div>
              )}

              <div style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '18px' }}>{perfil?.lanchonete?.nome}</p>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                  ID: #{perfil?.lanchonete?.id} · /{slug}
                </p>
              </div>

              {/* Link da Loja */}
              <div style={{ width: '100%', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', padding: '14px 16px' }}>
                <p style={{ margin: '0 0 6px 0', fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Link do Cardápio</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <a href={linkDaLoja} target="_blank" rel="noreferrer"
                    style={{ flex: 1, fontSize: '13px', wordBreak: 'break-all', color: 'var(--primary-color)', textDecoration: 'none' }}>
                    {linkDaLoja}
                  </a>
                  <button onClick={() => copiar(linkDaLoja, 'link')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', flexShrink: 0 }}>
                    {copiado === 'link' ? <CheckCircle size={18} color="#10b981" /> : <Copy size={18} />}
                  </button>
                </div>
              </div>

              {/* Ações */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                <button className="btn btn-primary" onClick={baixarQR}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <Download size={18} /> Baixar QR Code (PNG)
                </button>
                <button className="btn btn-secondary" onClick={partilhar}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <Share2 size={18} /> Partilhar Link
                </button>
              </div>

              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                Imprima o QR Code e coloque no balcão. Os clientes escaneiam e fazem o pedido diretamente.
              </p>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}

export default Perfil;
