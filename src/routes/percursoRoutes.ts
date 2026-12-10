import { Router } from 'express';
import {
  listarPercursos,
  obterPercurso,
  criarPercurso,
  atualizarPercurso,
  removerPercurso,
} from '../controllers/percursoController.js';
import { authenticate, optionalAuth } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listarPercursos);
router.get('/:id', optionalAuth, obterPercurso);
router.post('/', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), criarPercurso);
router.put('/:id', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), atualizarPercurso);
router.delete('/:id', authenticate, authorizeRoles('Administrador', 'Gestor'), removerPercurso);

export default router;
