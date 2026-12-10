import { Response } from 'express';
import { Desafio } from '../models/Desafio.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const listarDesafios = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { pontoId, estado, page = '1', limit = '20' } = req.query;
    const isStaff = !!req.user;
    const filtro: any = {};

    if (!isStaff) {
      filtro.estado = 'Publicado';
    } else if (estado) {
      filtro.estado = estado;
    }

    if (pontoId) filtro.pontoId = pontoId;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));

    const projection = isStaff ? '' : '-respostaCorreta';

    const [dados, total] = await Promise.all([
      Desafio.find(filtro)
        .select(projection)
        .populate('pontoId', 'titulo codigoQR')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Desafio.countDocuments(filtro),
    ]);

    res.json({ dados, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar desafios.', erro: error.message });
  }
};

export const criarDesafio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { pontoId, pergunta, opcoes, respostaCorreta, pontuacao, estado } = req.body;
    const opcoesLimpas = Array.isArray(opcoes)
      ? opcoes.map((opcao) => String(opcao).trim()).filter(Boolean)
      : [];

    if (!pontoId || !String(pergunta || '').trim() || opcoesLimpas.length < 2 || opcoesLimpas.length > 4) {
      res.status(400).json({ mensagem: 'Ponto associado, pergunta e 2 a 4 opções são obrigatórios.' });
      return;
    }

    const indiceCorreto = Number(respostaCorreta);
    if (!Number.isInteger(indiceCorreto) || indiceCorreto < 0 || indiceCorreto >= opcoesLimpas.length) {
      res.status(400).json({ mensagem: 'A resposta correta tem de corresponder a uma das opções.' });
      return;
    }

    const xp = Number(pontuacao ?? 50);
    if (!Number.isFinite(xp) || xp < 1) {
      res.status(400).json({ mensagem: 'A pontuação deve ser um número positivo.' });
      return;
    }

    const estadoFinal = req.user!.perfil === 'Utilizador' ? 'Rascunho' : estado || 'Rascunho';

    const desafio = await Desafio.create({
      pontoId,
      pergunta: String(pergunta).trim(),
      opcoes: opcoesLimpas,
      respostaCorreta: indiceCorreto,
      pontuacao: xp,
      estado: estadoFinal,
    });

    res.status(201).json({ mensagem: 'Desafio criado com sucesso.', desafio });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar desafio.', erro: error.message });
  }
};

export const atualizarDesafio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const desafio = await Desafio.findById(req.params.id);
    if (!desafio) {
      res.status(404).json({ mensagem: 'Desafio não encontrado.' });
      return;
    }

    const { pontoId, pergunta, opcoes, respostaCorreta, pontuacao, estado } = req.body;

    if (req.user!.perfil === 'Utilizador') {
      if (desafio.estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Desafios publicados só podem ser alterados por Gestores ou Administradores.' });
        return;
      }
      if (estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Apenas Gestores ou Administradores podem publicar desafios.' });
        return;
      }
    }

    const novasOpcoes =
      opcoes !== undefined
        ? (Array.isArray(opcoes) ? opcoes.map((opcao) => String(opcao).trim()).filter(Boolean) : [])
        : desafio.opcoes;

    if (novasOpcoes.length < 2 || novasOpcoes.length > 4) {
      res.status(400).json({ mensagem: 'O desafio deve ter entre 2 e 4 opções.' });
      return;
    }

    const novoIndice = respostaCorreta !== undefined ? Number(respostaCorreta) : desafio.respostaCorreta;
    if (!Number.isInteger(novoIndice) || novoIndice < 0 || novoIndice >= novasOpcoes.length) {
      res.status(400).json({ mensagem: 'A resposta correta tem de corresponder a uma das opções.' });
      return;
    }

    const novoXp = pontuacao !== undefined ? Number(pontuacao) : desafio.pontuacao;
    if (!Number.isFinite(novoXp) || novoXp < 1) {
      res.status(400).json({ mensagem: 'A pontuação deve ser um número positivo.' });
      return;
    }

    if (pontoId) desafio.pontoId = pontoId;
    if (pergunta) desafio.pergunta = String(pergunta).trim();
    desafio.opcoes = novasOpcoes;
    desafio.respostaCorreta = novoIndice;
    desafio.pontuacao = novoXp;
    if (estado && ['Publicado', 'Rascunho'].includes(estado)) {
      desafio.estado = estado;
    }

    await desafio.save();
    res.json({ mensagem: 'Desafio atualizado com sucesso.', desafio });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar desafio.', erro: error.message });
  }
};

export const removerDesafio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const desafio = await Desafio.findByIdAndDelete(req.params.id);
    if (!desafio) {
      res.status(404).json({ mensagem: 'Desafio não encontrado.' });
      return;
    }
    res.json({ mensagem: 'Desafio removido com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao remover desafio.', erro: error.message });
  }
};
