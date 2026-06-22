import React, { useState, useRef } from 'react';
import { Upload, Link as LinkIcon, Image as ImageIcon, X } from 'lucide-react';
import api from '../services/api';

/**
 * Componente genérico para upload de imagens ou inserção de URL.
 * 
 * @param {string} value - O URL da imagem actual.
 * @param {function} onChange - Função chamada quando o URL da imagem muda.
 * @param {string} label - Rótulo do campo.
 * @param {string} placeholder - Placeholder para o campo de URL.
 */
function ImageUploader({ value, onChange, label = 'Imagem', placeholder = 'https://...' }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [mode, setMode] = useState('upload'); // 'upload' ou 'url'
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo de ficheiro basic
    if (!file.type.startsWith('image/')) {
      setUploadError('Por favor, selecciona uma imagem válida.');
      return;
    }

    // Validar tamanho (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('A imagem não pode exceder 5MB.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadError('');
      
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      // Se sucesso, atualizar o URL da imagem (neste caso o baseURL não é necessário se for o mesmo domínio, 
      // ou pode usar api.defaults.baseURL para ter url absoluto).
      // Como a API e a imagem estão no mesmo servidor/domínio, a URL pode ser relativa ou absoluta.
      // O backend devolve algo como "/uploads/img-123.jpg". Precisamos de prefixar com o BASE_URL da API se os frontends estiverem separados.
      
      let imageUrl = response.data.url;
      const apiBaseUrl = api.defaults.baseURL.replace('/api', ''); // Remover /api para pegar a raiz (http://localhost:3000)
      
      if (imageUrl.startsWith('/')) {
        imageUrl = `${apiBaseUrl}${imageUrl}`;
      }

      onChange(imageUrl);
      
    } catch (error) {
      console.error('Erro no upload:', error);
      setUploadError(error.response?.data?.erro || 'Erro ao enviar a imagem.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Reset do input
      }
    }
  };

  return (
    <div className="form-group image-uploader-group" style={{ marginBottom: '15px' }}>
      <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>{label}</label>
      
      <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
        <button 
          type="button" 
          onClick={() => setMode('upload')}
          className={`btn btn-sm ${mode === 'upload' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px' }}
        >
          <Upload size={16} /> Enviar Ficheiro
        </button>
        <button 
          type="button" 
          onClick={() => setMode('url')}
          className={`btn btn-sm ${mode === 'url' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px' }}
        >
          <LinkIcon size={16} /> Usar URL
        </button>
      </div>

      <div style={{ padding: '15px', border: '1px dashed var(--border)', borderRadius: '8px', backgroundColor: 'var(--bg-card)' }}>
        
        {mode === 'upload' ? (
          <div style={{ textAlign: 'center' }}>
            <input 
              type="file" 
              accept="image/jpeg, image/png, image/webp" 
              onChange={handleFileChange}
              ref={fileInputRef}
              style={{ display: 'none' }}
              id={`upload-${label}`}
            />
            
            <label htmlFor={`upload-${label}`} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '20px 0' }}>
              <ImageIcon size={32} color="var(--text-tertiary)" />
              <span style={{ color: 'var(--text-secondary)' }}>
                {isUploading ? 'A enviar...' : 'Clica para escolher uma imagem (Máx: 5MB)'}
              </span>
            </label>
            
            {uploadError && <div style={{ color: 'var(--danger-color)', fontSize: '13px', marginTop: '10px' }}>{uploadError}</div>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input 
              type="url" 
              className="input" 
              placeholder={placeholder}
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
            />
            <small style={{ color: 'var(--text-tertiary)' }}>Cola um link direto para uma imagem (http://...).</small>
          </div>
        )}

        {/* Preview */}
        {value && (
          <div style={{ marginTop: '15px', position: 'relative', display: 'inline-block' }}>
            <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: 'var(--text-tertiary)' }}>Pré-visualização:</p>
            <div style={{ position: 'relative', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
              <img 
                src={value} 
                alt="Preview" 
                style={{ maxWidth: '100%', maxHeight: '150px', objectFit: 'contain', display: 'block' }} 
                onError={(e) => { e.target.src = 'https://via.placeholder.com/150?text=Erro+na+Imagem' }}
              />
              <button 
                type="button" 
                onClick={() => onChange('')}
                style={{ position: 'absolute', top: '5px', right: '5px', background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                title="Remover Imagem"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default ImageUploader;
