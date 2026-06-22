import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, LogOut } from 'lucide-react';
import '../styles/Login.css'; // Reaproveitar estilos base de login (background)

function Bloqueado() {
  const { logout, usuario } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card" style={{ textAlign: 'center', padding: '50px 40px' }}>
          
          <div className="login-icon-container" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.4)' }}>
            <ShieldAlert size={36} className="login-icon-lucide" />
          </div>

          <h1 style={{ color: '#0f172a', fontSize: '28px', marginBottom: '16px' }}>Acesso Bloqueado</h1>
          
          <p style={{ color: '#64748b', fontSize: '15px', lineHeight: '1.6', marginBottom: '24px' }}>
            Olá, <strong>{usuario?.nome || 'Utilizador'}</strong>.
            <br /><br />
            O acesso ao painel da sua lanchonete encontra-se temporariamente suspenso.
            A sua subscrição expirou ou foi desativada.
          </p>
          
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '20px', borderRadius: '16px', marginBottom: '32px' }}>
            <p style={{ margin: 0, fontWeight: 'bold', color: '#b91c1c', fontSize: '14px' }}>
              Por favor, contacte o Suporte MenuSmart para regularizar a sua situação.
            </p>
          </div>
          
          <button className="btn-block" onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#e2e8f0', color: '#0f172a', boxShadow: 'none' }}>
            <LogOut size={18} /> Sair da Conta
          </button>

          <div className="login-footer" style={{ marginTop: '32px' }}>
            <p>MenuSmart SaaS</p>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Bloqueado;
