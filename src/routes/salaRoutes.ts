import { Router } from 'express';
import { listarSalas, obterSala, criarSala, atualizarSala, removerSala } from '../controllers/salaController.js';
import { authenticate, optionalAuth } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listarSalas);
router.get('/:id', optionalAuth, obterSala);
router.post('/', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), criarSala);
router.put('/:id', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), atualizarSala);
router.delete('/:id', authenticate, authorizeRoles('Administrador', 'Gestor'), removerSala);

export default router;
