import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware.js';
import { UserRole } from '../models/User.js';

export const authorizeRoles = (...perfisPermitidos: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ mensagem: 'Não autenticado.' });
      return;
    }

    if (!perfisPermitidos.includes(req.user.perfil)) {
      res.status(403).json({
        mensagem: `Permissão negada. Esta operação requer um dos seguintes perfis: ${perfisPermitidos.join(', ')}.`,
      });
      return;
    }

    next();
  };
};
