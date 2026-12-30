import { Router } from 'express';
import {
  registo,
  login,
  gerarQrLogin,
  consumirQrLogin,
  getQrLoginImage,
  getPerfil,
  atualizarPerfil,
  alterarPassword,
  listarUtilizadores,
  listarPendentes,
  aprovarOuRejeitarConta,
  criarUtilizadorPorAdmin,
  atualizarPerfilUtilizador,
} from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/registo', registo);
router.post('/login', login);
router.post('/qr-login/consumir', consumirQrLogin);
router.get('/qr-login/image', getQrLoginImage);

router.get('/me', authenticate, getPerfil);
router.put('/perfil', authenticate, atualizarPerfil);
router.put('/alterar-password', authenticate, alterarPassword);
router.post('/qr-login/gerar', authenticate, gerarQrLogin);

router.get('/utilizadores', authenticate, authorizeRoles('Administrador'), listarUtilizadores);
router.patch('/utilizadores/:id', authenticate, authorizeRoles('Administrador'), atualizarPerfilUtilizador);
router.get('/pendentes', authenticate, authorizeRoles('Administrador'), listarPendentes);
router.patch('/pendentes/:id', authenticate, authorizeRoles('Administrador'), aprovarOuRejeitarConta);
router.post('/admin/criar-utilizador', authenticate, authorizeRoles('Administrador'), criarUtilizadorPorAdmin);

export default router;
