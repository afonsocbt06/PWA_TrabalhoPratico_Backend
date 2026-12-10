import { Response } from 'express';
import { Sala } from '../models/Sala.js';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const listarSalas = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, estado, sortBy = 'ordem', order = 'asc', page = '1', limit = '20' } = req.query;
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
    const sortDir = order === 'desc' ? -1 : 1;

    const [salas, total] = await Promise.all([
      Sala.find(filtro)
        .sort({ [String(sortBy)]: sortDir })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Sala.countDocuments(filtro),
    ]);

    const salasComContagem = await Promise.all(
      salas.map(async (s) => {
        const countFilter: any = { sala: s._id };
        if (!isStaff) countFilter.estado = 'Publicado';
        const totalPontos = await PontoInteresse.countDocuments(countFilter);
        return { ...s, totalPontos };
      })
    );

    res.json({ dados: salasComContagem, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar salas.', erro: error.message });
  }
};

export const obterSala = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sala = await Sala.findById(req.params.id);
    if (!sala) {
      res.status(404).json({ mensagem: 'Sala não encontrada.' });
      return;
    }
    if (!req.user && sala.estado !== 'Publicado') {
      res.status(403).json({ mensagem: 'Conteúdo em rascunho não acessível a visitantes.' });
      return;
    }
    res.json(sala);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao obter sala.', erro: error.message });
  }
};

export const criarSala = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome, piso, descricao, ordem, imagemUrl, estado } = req.body;
    if (!nome || !descricao) {
      res.status(400).json({ mensagem: 'Nome e descrição da sala são obrigatórios.' });
      return;
    }

    const estadoFinal = req.user!.perfil === 'Utilizador' ? 'Rascunho' : estado || 'Rascunho';

    const sala = await Sala.create({
      nome,
      piso,
      descricao,
      ordem,
      imagemUrl,
      estado: estadoFinal,
    });

    res.status(201).json({ mensagem: 'Sala criada com sucesso.', sala });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar sala.', erro: error.message });
  }
};

export const atualizarSala = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sala = await Sala.findById(req.params.id);
    if (!sala) {
      res.status(404).json({ mensagem: 'Sala não encontrada.' });
      return;
    }

    const { nome, piso, descricao, ordem, imagemUrl, estado } = req.body;

    if (req.user!.perfil === 'Utilizador') {
      if (sala.estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Conteúdos publicados só podem ser alterados por Gestores ou Administradores.' });
        return;
      }
      if (estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Apenas Gestores ou Administradores podem publicar conteúdos.' });
        return;
      }
    }

    if (nome) sala.nome = nome;
    if (piso) sala.piso = piso;
    if (descricao) sala.descricao = descricao;
    if (ordem !== undefined) sala.ordem = Number(ordem);
    if (imagemUrl !== undefined) sala.imagemUrl = imagemUrl;
    if (estado && ['Publicado', 'Rascunho'].includes(estado)) {
      sala.estado = estado;
    }

    await sala.save();
    res.json({ mensagem: 'Sala atualizada com sucesso.', sala });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar sala.', erro: error.message });
  }
};

export const removerSala = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sala = await Sala.findById(req.params.id);
    if (!sala) {
      res.status(404).json({ mensagem: 'Sala não encontrada.' });
      return;
    }

    const pontosAssociados = await PontoInteresse.countDocuments({ sala: sala._id });
    if (pontosAssociados > 0) {
      res.status(400).json({ mensagem: 'Não é possível remover uma sala com pontos de interesse associados.' });
      return;
    }

    await sala.deleteOne();
    res.json({ mensagem: 'Sala removida com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao remover sala.', erro: error.message });
  }
};
