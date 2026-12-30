import { Response } from 'express';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { Desafio } from '../models/Desafio.js';
import { Sala } from '../models/Sala.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const listarPontos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      sala,
      categoria,
      estado,
      search,
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    const isStaff = !!req.user;
    const filtro: any = {};

    if (!isStaff) {
      filtro.estado = 'Publicado';
      const salasPublicadas = await Sala.find({ estado: 'Publicado' }).distinct('_id');
      const salasPermitidas = sala
        ? salasPublicadas.filter((id) => String(id) === String(sala))
        : salasPublicadas;
      filtro.sala = { $in: salasPermitidas };
    } else {
      if (estado) filtro.estado = estado;
      if (sala) filtro.sala = sala;
    }

    if (categoria) filtro.categoria = categoria;
    if (search) {
      filtro.$or = [
        { titulo: { $regex: search, $options: 'i' } },
        { autor: { $regex: search, $options: 'i' } },
        { codigoQR: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));
    const sortDir = order === 'asc' ? 1 : -1;

    const [dados, total] = await Promise.all([
      PontoInteresse.find(filtro)
        .populate('sala', 'nome piso')
        .sort({ [String(sortBy)]: sortDir })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      PontoInteresse.countDocuments(filtro),
    ]);

    res.json({ dados, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar pontos de interesse.', erro: error.message });
  }
};

export const obterPorIdOuQR = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { identificador } = req.params;
    const isStaff = !!req.user;

    const isObjectId = /^[0-9a-fA-F]{24}$/.test(identificador);
    const ponto = await PontoInteresse.findOne(
      isObjectId ? { $or: [{ _id: identificador }, { codigoQR: identificador }] } : { codigoQR: identificador }
    ).populate('sala', 'nome piso estado');

    if (!ponto) {
      res.status(404).json({ mensagem: 'Ponto de interesse não encontrado.' });
      return;
    }

    if (
      !isStaff &&
      (ponto.estado !== 'Publicado' || (ponto.sala as any)?.estado !== 'Publicado')
    ) {
      res.status(403).json({ mensagem: 'Este ponto de interesse não está disponível.' });
      return;
    }

    const desafioFiltro: any = { pontoId: ponto._id };
    if (!isStaff) desafioFiltro.estado = 'Publicado';

    const desafioDoc = await Desafio.findOne(desafioFiltro);
    const desafio = desafioDoc
      ? {
          _id: desafioDoc._id,
          pergunta: desafioDoc.pergunta,
          opcoes: desafioDoc.opcoes,
          pontuacao: desafioDoc.pontuacao,
          ...(isStaff ? { respostaCorreta: desafioDoc.respostaCorreta } : {}),
        }
      : null;

    res.json({ ...ponto.toObject(), desafio });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao consultar ponto de interesse.', erro: error.message });
  }
};

export const criarPonto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { titulo, autor, sala, categoria, descricao, imagemUrl, galeria, documentosPdf, videoUrl, audioUrl, estado, layoutConfig } =
      req.body;

    if (!titulo || !sala || !categoria || !descricao) {
      res.status(400).json({ mensagem: 'Título, sala, categoria e descrição são obrigatórios.' });
      return;
    }

    const estadoFinal = req.user!.perfil === 'Utilizador' ? 'Rascunho' : estado || 'Rascunho';
    // Formato mais legível: MV-PNT-XXXX (MV = Museu Vivo, PNT = Ponto)
    const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
    const timestampPart = Date.now().toString(36).toUpperCase().slice(-4);
    const codigoQR = `MV-PNT-${timestampPart}${randomPart}`;

    const ponto = await PontoInteresse.create({
      titulo,
      autor,
      sala,
      categoria,
      descricao,
      imagemUrl,
      galeria: galeria || [],
      documentosPdf: documentosPdf || [],
      videoUrl: videoUrl || '',
      audioUrl: audioUrl || '',
      estado: estadoFinal,
      layoutConfig: layoutConfig || undefined,
      codigoQR,
    });

    res.status(201).json({ mensagem: 'Ponto de interesse criado com sucesso.', ponto });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar ponto de interesse.', erro: error.message });
  }
};

export const atualizarPonto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ponto = await PontoInteresse.findById(req.params.id);
    if (!ponto) {
      res.status(404).json({ mensagem: 'Ponto de interesse não encontrado.' });
      return;
    }

    const { titulo, autor, sala, categoria, descricao, imagemUrl, galeria, documentosPdf, videoUrl, audioUrl, estado, layoutConfig } =
      req.body;

    if (req.user!.perfil === 'Utilizador') {
      if (ponto.estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Conteúdos publicados só podem ser alterados por Gestores ou Administradores.' });
        return;
      }
      if (estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Apenas Gestores ou Administradores podem publicar conteúdos.' });
        return;
      }
    }

    if (titulo) ponto.titulo = titulo;
    if (autor !== undefined) ponto.autor = autor;
    if (sala) ponto.sala = sala;
    if (categoria) ponto.categoria = categoria;
    if (descricao) ponto.descricao = descricao;
    if (imagemUrl !== undefined) ponto.imagemUrl = imagemUrl;
    if (galeria !== undefined) ponto.galeria = galeria;
    if (documentosPdf !== undefined) ponto.documentosPdf = documentosPdf;
    if (videoUrl !== undefined) ponto.videoUrl = videoUrl;
    if (audioUrl !== undefined) ponto.audioUrl = audioUrl;
    if (layoutConfig) ponto.layoutConfig = layoutConfig;
    if (estado && ['Publicado', 'Rascunho'].includes(estado)) {
      ponto.estado = estado;
    }

    await ponto.save();
    res.json({ mensagem: 'Ponto de interesse atualizado com sucesso.', ponto });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar ponto de interesse.', erro: error.message });
  }
};

export const removerPonto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ponto = await PontoInteresse.findByIdAndDelete(req.params.id);
    if (!ponto) {
      res.status(404).json({ mensagem: 'Ponto de interesse não encontrado.' });
      return;
    }
    await Desafio.deleteMany({ pontoId: ponto._id });
    res.json({ mensagem: 'Ponto de interesse removido com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao remover ponto de interesse.', erro: error.message });
  }
};

export const descarregarQrPonto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ponto = await PontoInteresse.findById(req.params.id);
    if (!ponto) {
      res.status(404).json({ mensagem: 'Ponto de interesse não encontrado.' });
      return;
    }

    const formato = req.query.formato === 'png' ? 'png' : 'svg';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const targetUrl = `${clientUrl}/obra/${ponto.codigoQR}`;

    if (formato === 'png') {
      const buffer = await QRCode.toBuffer(targetUrl, { width: 512, margin: 2, errorCorrectionLevel: 'M' });
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="${ponto.codigoQR}.png"`);
      res.send(buffer);
      return;
    }

    const svg = await QRCode.toString(targetUrl, { type: 'svg', width: 512, margin: 2, errorCorrectionLevel: 'M' });
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Content-Disposition', `attachment; filename="${ponto.codigoQR}.svg"`);
    res.send(svg);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao gerar QR Code.', erro: error.message });
  }
};
