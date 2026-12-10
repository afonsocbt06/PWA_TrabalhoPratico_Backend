import { Router } from 'express';
import { listarDesafios, criarDesafio, atualizarDesafio, removerDesafio } from '../controllers/desafioController.js';
import { authenticate, optionalAuth } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listarDesafios);
router.post('/', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), criarDesafio);
router.put('/:id', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), atualizarDesafio);
router.delete('/:id', authenticate, authorizeRoles('Administrador', 'Gestor'), removerDesafio);

export default router;
