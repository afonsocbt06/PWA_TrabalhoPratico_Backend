import { Response } from 'express';
import { VisitorSession } from '../models/VisitorSession.js';
import { Satisfacao } from '../models/Satisfacao.js';
import { Encomenda } from '../models/Encomenda.js';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { User } from '../models/User.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const obterMetricasDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { dataInicio, dataFim, agrupamento = 'dia' } = req.query;

    const dateFilter: any = {};
    if (dataInicio || dataFim) {
      dateFilter.$gte = dataInicio ? new Date(String(dataInicio)) : new Date(Date.now() - 30 * 86400000);
      const end = dataFim ? new Date(String(dataFim)) : new Date();
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const sessionMatch = Object.keys(dateFilter).length ? { criadoEm: dateFilter } : {};

    const [
      visitasIniciadas,
      sessoesComDistincao,
      respostasSatisfacao,
      totalEncomendas,
      encomendasPendentes,
      mediaSatAgg,
      pontosMaisVisitados,
      contasPendentes,
    ] = await Promise.all([
      VisitorSession.countDocuments(sessionMatch),
      VisitorSession.countDocuments({ ...sessionMatch, 'distincoesConquistadas.0': { $exists: true } }),
      Satisfacao.countDocuments(Object.keys(dateFilter).length ? { dataResposta: dateFilter } : {}),
      Encomenda.countDocuments(Object.keys(dateFilter).length ? { criadoEm: dateFilter } : {}),
      Encomenda.countDocuments({ estado: { $in: ['confirmada', 'pronta_levantamento'] } }),
      Satisfacao.aggregate([
        ...(Object.keys(dateFilter).length ? [{ $match: { dataResposta: dateFilter } }] : []),
        { $group: { _id: null, media: { $avg: '$classificacaoGlobal' } } },
      ]),
      PontoInteresse.find({ estado: 'Publicado' })
        .populate('sala', 'nome')
        .sort({ visitasContador: -1 })
        .limit(5),
      User.countDocuments({ estado: 'pendente' }),
    ]);

    const dateFormat =
      agrupamento === 'mes' ? '%Y-%m' : agrupamento === 'semana' ? '%Y-W%V' : '%Y-%m-%d';

    const serieTemporal = await VisitorSession.aggregate([
      ...(Object.keys(sessionMatch).length ? [{ $match: sessionMatch }] : []),
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$criadoEm' } },
          visitas: { $sum: 1 },
          concluidos: {
            $sum: {
              $cond: [{ $gt: [{ $size: '$distincoesConquistadas' }, 0] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      kpis: {
        visitasIniciadas,
        percursosConcluidos: sessoesComDistincao,
        respostasSatisfacao,
        totalEncomendas,
        encomendasPendentes,
        mediaSatisfacao: mediaSatAgg[0]?.media ? Number(mediaSatAgg[0].media.toFixed(1)) : 0,
        contasPendentes,
      },
      serieTemporal: serieTemporal.map((item) => ({
        periodo: item._id,
        visitas: item.visitas,
        concluidos: item.concluidos,
      })),
      pontosMaisVisitados,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao calcular métricas do dashboard.', erro: error.message });
  }
};
