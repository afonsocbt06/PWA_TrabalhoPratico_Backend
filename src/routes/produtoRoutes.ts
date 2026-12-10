import { Router } from 'express';
import {
  listarProdutos,
  obterProduto,
  criarProduto,
  atualizarProduto,
  removerProduto,
} from '../controllers/produtoController.js';
import { authenticate, optionalAuth } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listarProdutos);
router.get('/:id', optionalAuth, obterProduto);
router.post('/', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), criarProduto);
router.put('/:id', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), atualizarProduto);
router.delete('/:id', authenticate, authorizeRoles('Administrador', 'Gestor'), removerProduto);

export default router;
