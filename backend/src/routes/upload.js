const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { autenticar } = require('../middleware/auth');

// Configuração do multer para guardar em public/uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // __dirname é src/routes, precisamos ir para ../../public/uploads
    cb(null, path.join(__dirname, '../../public/uploads'));
  },
  filename: function (req, file, cb) {
    // Gerar nome único para evitar sobreposição
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'img-' + uniqueSuffix + ext);
  }
});

// Filtro para aceitar apenas imagens
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png' || file.mimetype === 'image/webp') {
    cb(null, true);
  } else {
    cb(new Error('Apenas ficheiros de imagem (JPG, PNG, WebP) são permitidos'), false);
  }
};

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Limite de 5MB
  },
  fileFilter: fileFilter
});

/**
 * POST /api/upload
 * Faz upload de uma imagem e devolve o URL público
 */
router.post('/', autenticar, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'Nenhum ficheiro recebido.' });
    }

    // O URL público será o caminho estático configurado no express
    // Se express servindo /uploads a partir de public/uploads:
    const fileUrl = `/uploads/${req.file.filename}`;
    
    res.json({
      sucesso: true,
      url: fileUrl,
      mensagem: 'Imagem carregada com sucesso!'
    });
  } catch (error) {
    console.error('Erro no upload:', error);
    res.status(500).json({ erro: 'Erro interno ao processar upload da imagem.' });
  }
});

// Middleware de tratamento de erro do multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ erro: 'A imagem é muito grande. O limite é de 5MB.' });
    }
    return res.status(400).json({ erro: `Erro no upload: ${error.message}` });
  } else if (error) {
    return res.status(400).json({ erro: error.message });
  }
  next();
});

module.exports = router;
