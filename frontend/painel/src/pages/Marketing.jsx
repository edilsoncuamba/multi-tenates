import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import {
  Gift, Ticket, Image, Settings, Plus, Check, X, Tag, TrendingUp
} from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import '../styles/Marketing.css';

function Marketing() {
  const [activeTab, setActiveTab] = useState('cupons');
  const [cupons, setCupons] = useState([]);
  const [config, setConfig] = useState({
    bannerUrl: '',
    bannerActivo: false,
    fidelidadeActiva: false,
    fidelidadePontosMeta: 10,
    fidelidadePremio: ''
  });
  
  const [novoCupom, setNovoCupom] = useState({
    codigo: '',
    descontoPercent: '',
    descontoFixo: '',
    validoAte: ''
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    setLoading(true);
    try {
      const [resCupons, resConfig] = await Promise.all([
        api.get('/marketing/cupons'),
        api.get('/marketing/configuracoes')
      ]);
      setCupons(resCupons.data || []);
      if (resConfig.data) {
        setConfig({
          bannerUrl: resConfig.data.bannerUrl || '',
          bannerActivo: resConfig.data.bannerActivo || false,
          fidelidadeActiva: resConfig.data.fidelidadeActiva || false,
          fidelidadePontosMeta: resConfig.data.fidelidadePontosMeta || 10,
          fidelidadePremio: resConfig.data.fidelidadePremio || ''
        });
      }
    } catch (error) {
      console.error('Erro ao carregar marketing:', error);
    }
    setLoading(false);
  }

  async function handleCriarCupom(e) {
    e.preventDefault();
    try {
      await api.post('/marketing/cupons', novoCupom);
      setNovoCupom({ codigo: '', descontoPercent: '', descontoFixo: '', validoAte: '' });
      carregarDados();
      alert('Cupom criado com sucesso!');
    } catch (error) {
      alert(error.response?.data?.erro || 'Erro ao criar cupom');
    }
  }

  async function handleToggleCupom(id) {
    try {
      await api.put(`/marketing/cupons/${id}/toggle`);
      carregarDados();
    } catch (error) {
      alert('Erro ao alterar cupom');
    }
  }

  async function handleSalvarConfig(e) {
    e.preventDefault();
    try {
      await api.put('/marketing/configuracoes', config);
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      alert('Erro ao salvar configurações');
    }
  }

  return (
    <Layout>
      <div className="marketing-container page-container">
        <header className="page-header">
          <div className="header-title">
            <TrendingUp size={32} className="text-primary" />
            <div>
              <h1>Motor de Vendas</h1>
              <p className="text-secondary">Atraia mais clientes e aumente o ticket médio</p>
            </div>
          </div>
        </header>

        <div className="marketing-tabs">
          <button 
            className={`tab-btn ${activeTab === 'cupons' ? 'active' : ''}`}
            onClick={() => setActiveTab('cupons')}
          >
            <Ticket size={20} />
            Cupons
          </button>
          <button 
            className={`tab-btn ${activeTab === 'fidelidade' ? 'active' : ''}`}
            onClick={() => setActiveTab('fidelidade')}
          >
            <Gift size={20} />
            Fidelidade
          </button>
          <button 
            className={`tab-btn ${activeTab === 'banner' ? 'active' : ''}`}
            onClick={() => setActiveTab('banner')}
          >
            <Image size={20} />
            Banners
          </button>
        </div>

        <div className="marketing-content card">
          {loading ? (
            <div className="loading-state">A carregar...</div>
          ) : (
            <>
              {/* TAB: CUPONS */}
              {activeTab === 'cupons' && (
                <div className="tab-pane">
                  <div className="split-view">
                    <div className="form-section">
                      <h3>Criar Novo Cupom</h3>
                      <form onSubmit={handleCriarCupom} className="marketing-form">
                        <div className="form-group">
                          <label>Código do Cupom</label>
                          <input 
                            type="text" 
                            placeholder="Ex: SEXTA20"
                            value={novoCupom.codigo}
                            onChange={e => setNovoCupom({...novoCupom, codigo: e.target.value.toUpperCase()})}
                            required
                          />
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label>Desconto (%)</label>
                            <input 
                              type="number" 
                              placeholder="Ex: 20"
                              value={novoCupom.descontoPercent}
                              onChange={e => setNovoCupom({...novoCupom, descontoPercent: e.target.value, descontoFixo: ''})}
                              min="1" max="100"
                            />
                          </div>
                          <div className="form-group">
                            <label>Ou Fixo (MT)</label>
                            <input 
                              type="number" 
                              placeholder="Ex: 150"
                              value={novoCupom.descontoFixo}
                              onChange={e => setNovoCupom({...novoCupom, descontoFixo: e.target.value, descontoPercent: ''})}
                              min="1"
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <label>Válido até (Opcional)</label>
                          <input 
                            type="datetime-local" 
                            value={novoCupom.validoAte}
                            onChange={e => setNovoCupom({...novoCupom, validoAte: e.target.value})}
                          />
                        </div>
                        <button type="submit" className="btn btn-primary w-full mt-4">
                          <Plus size={20} /> Adicionar Cupom
                        </button>
                      </form>
                    </div>
                    
                    <div className="list-section">
                      <h3>Cupons Ativos</h3>
                      <div className="cupons-list">
                        {cupons.length === 0 ? (
                          <div className="empty-state">Nenhum cupom criado.</div>
                        ) : (
                          cupons.map(cupom => (
                            <div key={cupom.id} className={`cupom-card ${cupom.activo ? 'activo' : 'inactivo'}`}>
                              <div className="cupom-info">
                                <strong>{cupom.codigo}</strong>
                                <span>
                                  {cupom.descontoPercent ? `${cupom.descontoPercent}%` : `${cupom.descontoFixo} MT`}
                                </span>
                                {cupom.validoAte && (
                                  <small>Até: {new Date(cupom.validoAte).toLocaleDateString()}</small>
                                )}
                              </div>
                              <button 
                                className={`toggle-btn ${cupom.activo ? 'on' : 'off'}`}
                                onClick={() => handleToggleCupom(cupom.id)}
                                title={cupom.activo ? 'Desativar' : 'Ativar'}
                              >
                                {cupom.activo ? <Check size={18}/> : <X size={18}/>}
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: FIDELIDADE */}
              {activeTab === 'fidelidade' && (
                <div className="tab-pane">
                  <h3>Programa de Fidelidade</h3>
                  <p className="text-secondary mb-4">Recompense clientes frequentes que pedem usando o número de telemóvel.</p>
                  
                  <form onSubmit={handleSalvarConfig} className="marketing-form max-w-md">
                    <div className="form-group flex-row mb-4">
                      <label className="toggle-switch">
                        <input 
                          type="checkbox" 
                          checked={config.fidelidadeActiva}
                          onChange={e => setConfig({...config, fidelidadeActiva: e.target.checked})}
                        />
                        <span className="slider round"></span>
                      </label>
                      <span>Activar Programa de Fidelidade</span>
                    </div>

                    {config.fidelidadeActiva && (
                      <div className="config-box">
                        <div className="form-group">
                          <label>Ao acumular (X pedidos)</label>
                          <input 
                            type="number" 
                            min="2" max="50"
                            value={config.fidelidadePontosMeta}
                            onChange={e => setConfig({...config, fidelidadePontosMeta: e.target.value})}
                          />
                        </div>
                        <div className="form-group">
                          <label>O cliente ganha:</label>
                          <input 
                            type="text" 
                            placeholder="Ex: 1 Hambúrguer Grátis"
                            value={config.fidelidadePremio}
                            onChange={e => setConfig({...config, fidelidadePremio: e.target.value})}
                          />
                        </div>
                      </div>
                    )}
                    
                    <button type="submit" className="btn btn-primary mt-4">
                      <Settings size={20} /> Salvar Fidelidade
                    </button>
                  </form>
                </div>
              )}

              {/* TAB: BANNER */}
              {activeTab === 'banner' && (
                <div className="tab-pane">
                  <h3>Banner Promocional</h3>
                  <p className="text-secondary mb-4">Destaque uma promoção no topo do cardápio digital do cliente.</p>
                  
                  <form onSubmit={handleSalvarConfig} className="marketing-form max-w-md">
                    <div className="form-group flex-row mb-4">
                      <label className="toggle-switch">
                        <input 
                          type="checkbox" 
                          checked={config.bannerActivo}
                          onChange={e => setConfig({...config, bannerActivo: e.target.checked})}
                        />
                        <span className="slider round"></span>
                      </label>
                      <span>Exibir Banner no Cardápio</span>
                    </div>

                    <ImageUploader 
                      label="Imagem do Banner" 
                      value={config.bannerUrl} 
                      onChange={(url) => setConfig({...config, bannerUrl: url})} 
                      placeholder="https://exemplo.com/banner.png"
                    />
                    <small className="text-secondary mt-1">Recomendado: 800x200 pixels. (Máx 5MB)</small>

                    {config.bannerUrl && (
                      <div className="banner-preview mt-4 mb-4">
                        <p className="mb-2"><strong>Pré-visualização:</strong></p>
                        <img src={config.bannerUrl} alt="Banner" className="preview-img" />
                      </div>
                    )}
                    
                    <button type="submit" className="btn btn-primary mt-4">
                      <Settings size={20} /> Salvar Banner
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}

export default Marketing;
