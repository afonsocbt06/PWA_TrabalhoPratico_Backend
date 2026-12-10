import { Response } from 'express';
import { Percurso } from '../models/Percurso.js';
import { Sala } from '../models/Sala.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const listarPercursos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, estado, page = '1', limit = '20' } = req.query;
    const isStaff = !!req.user;
    const filtro: any = {};

    if (!isStaff) {
      filtro.estado = 'Publicado';
    } else if (estado) {
      filtro.estado = estado;
    }

    if (search) {
      filtro.$or = [
        { nome: { $regex: search, $options: 'i' } },
        { descricao: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));
    const salasPublicadas = isStaff ? [] : await Sala.find({ estado: 'Publicado' }).distinct('_id');

    const [percursos, total] = await Promise.all([
      Percurso.find(filtro)
        .populate({
          path: 'pontos',
          match: isStaff ? {} : { estado: 'Publicado', sala: { $in: salasPublicadas } },
          select: 'titulo autor sala categoria imagemUrl codigoQR estado',
          populate: { path: 'sala', select: 'nome piso' },
        })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Percurso.countDocuments(filtro),
    ]);

    res.json({ dados: percursos, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar percursos.', erro: error.message });
  }
};

export const obterPercurso = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const isStaff = !!req.user;
    const salasPublicadas = isStaff ? [] : await Sala.find({ estado: 'Publicado' }).distinct('_id');
    const percurso = await Percurso.findById(req.params.id).populate({
      path: 'pontos',
      match: isStaff ? {} : { estado: 'Publicado', sala: { $in: salasPublicadas } },
      populate: { path: 'sala', select: 'nome piso' },
    });

    if (!percurso) {
      res.status(404).json({ mensagem: 'Percurso não encontrado.' });
      return;
    }

    if (!isStaff && percurso.estado !== 'Publicado') {
      res.status(403).json({ mensagem: 'Percurso em rascunho não disponível.' });
      return;
    }

    res.json(percurso);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao obter percurso.', erro: error.message });
  }
};

export const criarPercurso = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome, descricao, duracaoEstimada, pontos, estado, distincaoVirtual } = req.body;
    if (!nome || !descricao || !duracaoEstimada) {
      res.status(400).json({ mensagem: 'Nome, descrição e duração estimada são obrigatórios.' });
      return;
    }

    const estadoFinal = req.user!.perfil === 'Utilizador' ? 'Rascunho' : estado || 'Rascunho';

    const percurso = await Percurso.create({
      nome,
      descricao,
      duracaoEstimada: Number(duracaoEstimada),
      pontos: pontos || [],
      estado: estadoFinal,
      distincaoVirtual: distincaoVirtual || undefined,
    });

    res.status(201).json({ mensagem: 'Percurso criado com sucesso.', percurso });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar percurso.', erro: error.message });
  }
};

export const atualizarPercurso = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const percurso = await Percurso.findById(req.params.id);
    if (!percurso) {
      res.status(404).json({ mensagem: 'Percurso não encontrado.' });
      return;
    }

    const { nome, descricao, duracaoEstimada, pontos, estado, distincaoVirtual } = req.body;

    if (req.user!.perfil === 'Utilizador') {
      if (percurso.estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Percursos publicados só podem ser alterados por Gestores ou Administradores.' });
        return;
      }
      if (estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Apenas Gestores ou Administradores podem publicar percursos.' });
        return;
      }
    }

    if (nome) percurso.nome = nome;
    if (descricao) percurso.descricao = descricao;
    if (duracaoEstimada !== undefined) percurso.duracaoEstimada = Number(duracaoEstimada);
    if (pontos) percurso.pontos = pontos;
    if (distincaoVirtual) percurso.distincaoVirtual = distincaoVirtual;
    if (estado && ['Publicado', 'Rascunho'].includes(estado)) {
      percurso.estado = estado;
    }

    await percurso.save();
    res.json({ mensagem: 'Percurso atualizado com sucesso.', percurso });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar percurso.', erro: error.message });
  }
};

export const removerPercurso = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const percurso = await Percurso.findByIdAndDelete(req.params.id);
    if (!percurso) {
      res.status(404).json({ mensagem: 'Percurso não encontrado.' });
      return;
    }
    res.json({ mensagem: 'Percurso removido com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao remover percurso.', erro: error.message });
  }
};
