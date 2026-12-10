import { Router } from 'express';
import {
  iniciarSessaoVisita,
  atualizarPerfilVisita,
  obterResumoVisita,
  marcarPontoVisitado,
  responderDesafio,
} from '../controllers/visitaController.js';
import { requireVisitorSession } from '../middlewares/visitorMiddleware.js';

const router = Router();

router.post('/iniciar', iniciarSessaoVisita);
router.put('/perfil', requireVisitorSession, atualizarPerfilVisita);
router.get('/resumo', requireVisitorSession, obterResumoVisita);
router.post('/pontos/:pontoId/visitar', requireVisitorSession, marcarPontoVisitado);
router.post('/desafios/:desafioId/responder', requireVisitorSession, responderDesafio);

export default router;
