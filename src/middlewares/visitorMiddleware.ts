import { Request, Response, NextFunction } from 'express';
import { VisitorSession, IVisitorSession } from '../models/VisitorSession.js';

export interface VisitorRequest extends Request {
  visitorSession?: IVisitorSession;
}

export const requireVisitorSession = async (
  req: VisitorRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const codigo = (req.headers['x-visitor-session'] as string) || (req.query.sessao as string);
    if (!codigo) {
      res.status(401).json({ mensagem: 'Sessão de visitante não fornecida.' });
      return;
    }

    const sessao = await VisitorSession.findOne({ codigoSessao: codigo });
    if (!sessao) {
      res.status(401).json({ mensagem: 'Sessão de visitante inválida ou expirada.' });
      return;
    }

    req.visitorSession = sessao;
    next();
  } catch {
    res.status(500).json({ mensagem: 'Erro ao validar sessão de visitante.' });
  }
};
