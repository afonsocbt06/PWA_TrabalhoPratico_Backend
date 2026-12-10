import { Router } from 'express';
import {
  obterChatVisitante,
  enviarMensagemVisitante,
  listarConversasEquipa,
  obterMensagensSessaoEquipa,
  responderEquipa,
} from '../controllers/chatController.js';
import { requireVisitorSession } from '../middlewares/visitorMiddleware.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/visitante', requireVisitorSession, obterChatVisitante);
router.post('/visitante', requireVisitorSession, enviarMensagemVisitante);

router.get('/conversas', authenticate, authorizeRoles('Administrador', 'Gestor', 'Utilizador'), listarConversasEquipa);
router.get(
  '/conversas/:sessaoId',
  authenticate,
  authorizeRoles('Administrador', 'Gestor', 'Utilizador'),
  obterMensagensSessaoEquipa
);
router.post(
  '/conversas/:sessaoId',
  authenticate,
  authorizeRoles('Administrador', 'Gestor', 'Utilizador'),
  responderEquipa
);

export default router;
