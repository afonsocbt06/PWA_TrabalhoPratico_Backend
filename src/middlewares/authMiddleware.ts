import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser, UserRole } from '../models/User.js';

export interface AuthRequest extends Request {
  user?: IUser;
}

interface JwtPayload {
  id: string;
  perfil: UserRole;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ mensagem: 'Acesso negado. Token de autenticação não fornecido.' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'super_segredo_jwt_museu_vivo_2026';
    const decoded = jwt.verify(token, secret) as JwtPayload;

    const user = await User.findById(decoded.id);
    if (!user) {
      res.status(401).json({ mensagem: 'Utilizador associado ao token já não existe.' });
      return;
    }

    if (user.estado !== 'ativo') {
      res.status(403).json({ mensagem: 'A sua conta encontra-se pendente de aprovação ou inativa.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }
};

// Permite distinguir na mesma rota se o pedido vem de um colaborador autenticado ou de um visitante
export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const secret = process.env.JWT_SECRET || 'super_segredo_jwt_museu_vivo_2026';
      const decoded = jwt.verify(token, secret) as JwtPayload;
      const user = await User.findById(decoded.id);
      if (user && user.estado === 'ativo') {
        req.user = user;
      }
    }
  } catch {
    // Ignora token inválido em rotas públicas
  }
  next();
};
