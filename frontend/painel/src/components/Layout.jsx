import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Store, Package, Users, Banknote, Activity,
  ListTodo, MenuSquare, Tags, QrCode, History, BarChart2,
  LogOut, Volume2, VolumeX, TrendingUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAudioConfig, setAudioConfig } from '../utils/audio';
import { buscarPedidosActivos } from '../services/api';
import { conectarSocket, desconectarSocket } from '../services/socket';
import { canInstallPWA, isPWA, promptInstall, setupInstallPrompt } from '../utils/pwa';
import '../styles/Layout.css';

function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { usuario, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [audioConfig, setAudioState] = useState({ volume: 1.0, muted: false });
  const [pedidosPendentes, setPedidosPendentes] = useState(0);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  useEffect(() => {
    setAudioState(getAudioConfig());

    if (canInstallPWA() && !isPWA()) {
      setupInstallPrompt(() => setShowInstallPrompt(true));
    }
    
    if (usuario && usuario.role !== 'SUPERADMIN') {
      carregarContagemPedidos();
      
      const socket = conectarSocket(usuario?.lanchoneteId);
      
      socket.on('novo-pedido', (pedido) => {
        setPedidosPendentes(prev => prev + 1);
      });
      
      socket.on('pedido-actualizado', (pedido) => {
        // Se quisermos ser precisos, precisaríamos recarregar ou verificar o status
        if (pedido.status !== 'aguardando') {
          setPedidosPendentes(prev => Math.max(0, prev - 1));
        }
      });
      
      return () => {
        socket.off('novo-pedido');
        socket.off('pedido-actualizado');
      };
    }
  }, [usuario]);

  async function carregarContagemPedidos() {
    try {
      const dados = await buscarPedidosActivos();
      const aguardando = dados.pedidos.filter(p => p.status === 'aguardando').length;
      setPedidosPendentes(aguardando);
    } catch (err) {
      console.error('Erro ao carregar contagem de pedidos:', err);
    }
  }

  const toggleMute = () => {
    const newMuted = !audioConfig.muted;
    const newConfig = setAudioConfig({ muted: newMuted });
    setAudioState(newConfig);
  };

  const handleInstallClick = async () => {
    const installed = await promptInstall();
    if (installed) {
      setShowInstallPrompt(false);
    }
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    const newConfig = setAudioConfig({ volume: newVolume, muted: newVolume === 0 });
    setAudioState(newConfig);
  };

  function handleLogout() {
    if (confirm('Tens a certeza que queres sair?')) {
      logout();
      navigate('/login');
    }
  }

  function handleNavigate(path) {
    navigate(path);
    setMobileOpen(false);
  }

  const navItems = usuario?.role === 'SUPERADMIN' ? [
    { path: '/superadmin/dashboard', label: 'Dashboard SaaS', icon: <LayoutDashboard size={20} />, shortLabel: 'Dashboard' },
    { path: '/superadmin/lanchonetes', label: 'Lanchonetes (Tenants)', icon: <Store size={20} />, shortLabel: 'Lojas' },
    { path: '/superadmin/planos', label: 'Gestão de Planos', icon: <Package size={20} />, shortLabel: 'Planos' },
    { path: '/superadmin/usuarios', label: 'Gestão de Utilizadores', icon: <Users size={20} />, shortLabel: 'Utilizadores' },
    { path: '/superadmin/financeiro', label: 'Finanças (MRR)', icon: <Banknote size={20} />, shortLabel: 'Finanças' },
    { path: '/superadmin/sistema', label: 'Monitorização', icon: <Activity size={20} />, shortLabel: 'Sistema' }
  ] : [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, shortLabel: 'Dashboard' },
    { path: '/', label: 'Fila de Pedidos', icon: <ListTodo size={20} />, shortLabel: 'Fila', badge: pedidosPendentes },
    { path: '/cardapio', label: 'Cardápio', icon: <MenuSquare size={20} />, shortLabel: 'Cardápio' },
    { path: '/categorias', label: 'Categorias', icon: <Tags size={20} />, shortLabel: 'Categorias' },
    { path: '/perfil', label: 'Perfil da Loja', icon: <Store size={20} />, shortLabel: 'Perfil' },
    { path: '/gerar-link', label: 'QR Code Único', icon: <QrCode size={20} />, shortLabel: 'QR Code' },
    { path: '/historico', label: 'Histórico', icon: <History size={20} />, shortLabel: 'Histórico' },
    { path: '/relatorios', label: 'Relatórios', icon: <BarChart2 size={20} />, shortLabel: 'Relatórios' },
    { path: '/marketing', label: 'Motor de Vendas', icon: <TrendingUp size={20} />, shortLabel: 'Marketing' },
  ];

  return (
    <div className={`layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo" onClick={() => handleNavigate('/')}>
            <span className="logo-icon"><Store size={24} color="var(--primary-color)" /></span>
            {!sidebarCollapsed && (
              <div className="logo-text">
                <span className="logo-title">{usuario?.lanchonete?.nome || 'Lanchonete'}</span>
              </div>
            )}
          </div>
          <button
            className="sidebar-toggle desktop-only"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => handleNavigate(item.path)}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <span className="nav-item-icon" style={{ position: 'relative' }}>
                {item.icon}
                {item.badge > 0 && (
                  <span style={{
                    position: 'absolute', top: '-6px', right: '-8px', 
                    background: '#ef4444', color: 'white', fontSize: '10px', 
                    fontWeight: 'bold', padding: '2px 6px', borderRadius: '10px'
                  }}>
                    {item.badge}
                  </span>
                )}
              </span>
              {!sidebarCollapsed && (
                <span className="nav-item-label">
                  {item.label}
                </span>
              )}
              {location.pathname === item.path && (
                <span className="nav-active-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          {!sidebarCollapsed && (
            <div className="sidebar-user">
              <div className="user-avatar">
                {usuario?.nome?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="user-details">
                <span className="user-name">{usuario?.nome}</span>
                <span className="user-role">{usuario?.role}</span>
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <div className="sidebar-user collapsed-user" title={usuario?.nome}>
              <div className="user-avatar">
                {usuario?.nome?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            </div>
          )}
          <button
            className="sidebar-logout"
            onClick={handleLogout}
            title="Sair"
          >
            <span className="logout-icon"><LogOut size={20} /></span>
            {!sidebarCollapsed && <span>Sair</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="layout-content">
        {showInstallPrompt && (
          <div className="install-banner">
            <div>
              <strong>Instalar painel</strong>
              <p>Abra o painel como app no seu telemóvel.</p>
            </div>
            <div className="install-banner-actions">
              <button className="btn btn-secondary btn-sm" onClick={() => setShowInstallPrompt(false)}>Agora não</button>
              <button className="btn btn-primary btn-sm" onClick={handleInstallClick}>Instalar</button>
            </div>
          </div>
        )}

        {/* Mobile top bar */}
        <header className="mobile-header">
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
          >
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </button>
          <span className="mobile-title"><Store size={20} style={{marginRight: '8px', verticalAlign: 'middle'}}/> {usuario?.lanchonete?.nome || 'Painel Admin'}</span>
          <div className="mobile-header-actions" style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
            <button 
              onClick={toggleMute} 
              style={{background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0}}
              aria-label={audioConfig.muted ? 'Desativar som' : 'Ativar som'}
            >
              {audioConfig.muted || audioConfig.volume === 0 ? <VolumeX size={22} /> : <Volume2 size={22} />}
            </button>
            <div className="mobile-user-avatar">
              {usuario?.nome?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className="layout-main">
          {/* Desktop Audio Controls */}
          <div className="desktop-header-controls" style={{
            display: 'none', // Hide by default, show in desktop via CSS or just inline style
            padding: '10px 20px',
            background: 'var(--bg-primary)',
            borderBottom: '1px solid var(--border)',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '15px'
          }}>
            <div className="audio-controls" style={{display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: '20px'}}>
              <button 
                onClick={toggleMute}
                style={{background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center'}}
              >
                {audioConfig.muted || audioConfig.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={audioConfig.muted ? 0 : audioConfig.volume} 
                onChange={handleVolumeChange}
                style={{width: '80px', accentColor: 'var(--primary-color)'}}
              />
            </div>
          </div>

          <style dangerouslySetInnerHTML={{__html: `
            @media (min-width: 769px) {
              .desktop-header-controls { display: flex !important; }
            }
            @media (max-width: 768px) {
              .desktop-header-controls { display: none !important; }
            }
          `}} />

          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="mobile-tab-bar">
        {navItems.map((item) => (
          <button
            key={item.path}
            className={`mobile-tab ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => handleNavigate(item.path)}
          >
            <span className="mobile-tab-icon" style={{ position: 'relative' }}>
              {item.icon}
              {item.badge > 0 && (
                <span style={{
                  position: 'absolute', top: '-4px', right: '-8px', 
                  background: '#ef4444', color: 'white', fontSize: '9px', 
                  fontWeight: 'bold', padding: '1px 5px', borderRadius: '10px'
                }}>
                  {item.badge}
                </span>
              )}
            </span>
            <span className="mobile-tab-label">{item.shortLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default Layout;
