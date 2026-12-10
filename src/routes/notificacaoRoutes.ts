import { Router } from 'express';
import {
  listarNotificacoesEquipa,
  marcarNotificacaoEquipaLida,
  listarNotificacoesVisitante,
  marcarNotificacaoVisitanteLida,
} from '../controllers/notificacaoController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireVisitorSession } from '../middlewares/visitorMiddleware.js';

const router = Router();

router.get('/equipa', authenticate, listarNotificacoesEquipa);
router.patch('/equipa/:id/lida', authenticate, marcarNotificacaoEquipaLida);
router.get('/visitante', requireVisitorSession, listarNotificacoesVisitante);
router.patch('/visitante/:id/lida', requireVisitorSession, marcarNotificacaoVisitanteLida);

export default router;
