import { Router } from 'express';
import {
  listarPontos,
  obterPorIdOuQR,
  criarPonto,
  atualizarPonto,
  removerPonto,
  descarregarQrPonto,
} from '../controllers/pontoController.js';
import { authenticate, optionalAuth } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listarPontos);
router.get('/:id/qrcode', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), descarregarQrPonto);
router.get('/:identificador', optionalAuth, obterPorIdOuQR);
router.post('/', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), criarPonto);
router.put('/:id', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), atualizarPonto);
router.delete('/:id', authenticate, authorizeRoles('Administrador', 'Gestor'), removerPonto);

export default router;
