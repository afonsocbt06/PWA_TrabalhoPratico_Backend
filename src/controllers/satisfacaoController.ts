import { Response } from 'express';
import { Satisfacao } from '../models/Satisfacao.js';
import { VisitorRequest } from '../middlewares/visitorMiddleware.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const submeterSatisfacao = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    const { classificacaoGlobal, clarezaConteudos, comentario } = req.body;

    if (
      !classificacaoGlobal ||
      !clarezaConteudos ||
      classificacaoGlobal < 1 ||
      classificacaoGlobal > 5 ||
      clarezaConteudos < 1 ||
      clarezaConteudos > 5
    ) {
      res.status(400).json({ mensagem: 'As classificações devem ser valores entre 1 e 5.' });
      return;
    }

    const existente = await Satisfacao.findOne({ sessaoId: sessao._id });
    if (existente) {
      res.status(409).json({ mensagem: 'Já submeteu o formulário de satisfação nesta sessão de visita.' });
      return;
    }

    const resposta = await Satisfacao.create({
      sessaoId: sessao._id,
      classificacaoGlobal: Number(classificacaoGlobal),
      clarezaConteudos: Number(clarezaConteudos),
      comentario: comentario || '',
    });

    res.status(201).json({ mensagem: 'Obrigado pela sua avaliação!', resposta });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao guardar avaliação.', erro: error.message });
  }
};

export const minhaSatisfacao = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const resposta = await Satisfacao.findOne({ sessaoId: req.visitorSession!._id });
    res.json({ submetida: !!resposta, resposta });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao consultar avaliação.', erro: error.message });
  }
};

export const listarSatisfacoes = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, classificacao, dataInicio, dataFim, page = '1', limit = '20' } = req.query;
    const filtro: any = {};

    if (classificacao) filtro.classificacaoGlobal = Number(classificacao);
    if (search) filtro.comentario = { $regex: search, $options: 'i' };
    if (dataInicio || dataFim) {
      filtro.dataResposta = {};
      if (dataInicio) filtro.dataResposta.$gte = new Date(String(dataInicio));
      if (dataFim) {
        const end = new Date(String(dataFim));
        end.setHours(23, 59, 59, 999);
        filtro.dataResposta.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));

    const [dados, total, medias] = await Promise.all([
      Satisfacao.find(filtro)
        .populate('sessaoId', 'codigoSessao')
        .sort({ dataResposta: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Satisfacao.countDocuments(filtro),
      Satisfacao.aggregate([
        {
          $group: {
            _id: null,
            mediaGlobal: { $avg: '$classificacaoGlobal' },
            mediaClareza: { $avg: '$clarezaConteudos' },
          },
        },
      ]),
    ]);

    res.json({
      dados,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      mediaGlobal: medias[0]?.mediaGlobal ? Number(medias[0].mediaGlobal.toFixed(1)) : 0,
      mediaClareza: medias[0]?.mediaClareza ? Number(medias[0].mediaClareza.toFixed(1)) : 0,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar avaliações.', erro: error.message });
  }
};
