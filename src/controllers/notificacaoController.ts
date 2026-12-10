import { Response } from 'express';
import { Notificacao } from '../models/Notificacao.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import { VisitorRequest } from '../middlewares/visitorMiddleware.js';

export const listarNotificacoesEquipa = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = String(req.user!._id);
    const notificacoes = await Notificacao.find({
      destinatarioTipo: 'equipa',
      lidaPor: { $ne: userId },
    })
      .sort({ criadoEm: -1 })
      .limit(15);

    res.json(notificacoes);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao obter notificações.', erro: error.message });
  }
};

export const marcarNotificacaoEquipaLida = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = String(req.user!._id);
    await Notificacao.findByIdAndUpdate(req.params.id, { $addToSet: { lidaPor: userId } });
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao marcar notificação.', erro: error.message });
  }
};

export const listarNotificacoesVisitante = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    const notificacoes = await Notificacao.find({
      destinatarioTipo: 'visitante',
      sessaoId: sessao._id,
      lidaPor: { $ne: sessao.codigoSessao },
    })
      .sort({ criadoEm: -1 })
      .limit(15);

    res.json(notificacoes);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao obter notificações.', erro: error.message });
  }
};

export const marcarNotificacaoVisitanteLida = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    await Notificacao.findByIdAndUpdate(req.params.id, { $addToSet: { lidaPor: sessao.codigoSessao } });
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao marcar notificação.', erro: error.message });
  }
};
