import { Request, Response } from 'express';
import crypto from 'crypto';
import { VisitorSession, IVisitorSession } from '../models/VisitorSession.js';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { Percurso } from '../models/Percurso.js';
import { Desafio } from '../models/Desafio.js';
import { VisitorRequest } from '../middlewares/visitorMiddleware.js';

// Verifica se a sessão concluiu todos os pontos publicados e desafios publicados de algum percurso
async function verificarEAtribuirDistincoes(sessao: IVisitorSession) {
  const percursosPublicados = await Percurso.find({ estado: 'Publicado' });
  const pontosVisitadosIds = new Set(sessao.pontosVisitados.map((p) => String(p.pontoId)));
  const desafiosRespondidosIds = new Set(sessao.desafiosRespondidos.map((d) => String(d.desafioId)));
  const distincoesExistentes = new Set(sessao.distincoesConquistadas.map((d) => String(d.percursoId)));

  const novasDistincoes: { percursoId: any; titulo: string }[] = [];

  for (const percurso of percursosPublicados) {
    if (percurso.pontos.length === 0 || distincoesExistentes.has(String(percurso._id))) continue;

    const pontosDoPercurso = await PontoInteresse.find({
      _id: { $in: percurso.pontos },
      estado: 'Publicado',
    }).select('_id');

    if (pontosDoPercurso.length === 0) continue;

    const todosPontosVisitados = pontosDoPercurso.every((p) => pontosVisitadosIds.has(String(p._id)));
    if (!todosPontosVisitados) continue;

    const desafiosDoPercurso = await Desafio.find({
      pontoId: { $in: pontosDoPercurso.map((p) => p._id) },
      estado: 'Publicado',
    }).select('_id');

    const todosDesafiosRespondidos = desafiosDoPercurso.every((d) => desafiosRespondidosIds.has(String(d._id)));

    if (todosDesafiosRespondidos) {
      sessao.distincoesConquistadas.push({
        percursoId: percurso._id as any,
        titulo: percurso.distincaoVirtual.titulo,
        conquistadaEm: new Date(),
      });
      novasDistincoes.push({ percursoId: percurso._id, titulo: percurso.distincaoVirtual.titulo });
    }
  }

  return novasDistincoes;
}

export const iniciarSessaoVisita = async (_req: Request, res: Response): Promise<void> => {
  try {
    const codigoSessao = `VISIT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const sessao = await VisitorSession.create({ codigoSessao });
    res.status(201).json(sessao);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao iniciar sessão de visita.', erro: error.message });
  }
};

export const atualizarPerfilVisita = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const { nome, email } = req.body;

    if (!String(nome || '').trim() || !String(email || '').trim()) {
      res.status(400).json({ mensagem: 'Nome e email são obrigatórios.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      res.status(400).json({ mensagem: 'Introduza um email válido.' });
      return;
    }

    const sessao = req.visitorSession!;
    sessao.nomeVisitante = String(nome).trim().slice(0, 80);
    sessao.emailVisitante = String(email).trim().toLowerCase().slice(0, 120);
    await sessao.save();

    res.json({
      codigoSessao: sessao.codigoSessao,
      nomeVisitante: sessao.nomeVisitante,
      emailVisitante: sessao.emailVisitante,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao guardar os dados do visitante.', erro: error.message });
  }
};

export const obterResumoVisita = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    const percursos = await Percurso.find({ estado: 'Publicado' }).populate({
      path: 'pontos',
      match: { estado: 'Publicado' },
      select: 'titulo codigoQR sala',
    });

    const pontosVisitadosIds = new Set(sessao.pontosVisitados.map((p) => String(p.pontoId)));

    const progressoPercursos = percursos.map((percurso) => {
      const totalPontos = percurso.pontos.length;
      const visitadosNoPercurso = percurso.pontos.filter((p: any) => pontosVisitadosIds.has(String(p._id))).length;
      const percentagem = totalPontos > 0 ? Math.round((visitadosNoPercurso / totalPontos) * 100) : 0;
      return {
        percursoId: percurso._id,
        nome: percurso.nome,
        totalPontos,
        visitados: visitadosNoPercurso,
        percentagem,
        concluido: sessao.distincoesConquistadas.some((d) => String(d.percursoId) === String(percurso._id)),
        distincaoVirtual: percurso.distincaoVirtual,
      };
    });

    res.json({
      codigoSessao: sessao.codigoSessao,
      pontosVisitados: sessao.pontosVisitados,
      desafiosRespondidos: sessao.desafiosRespondidos,
      pontuacaoTotal: sessao.pontuacaoTotal,
      distincoesConquistadas: sessao.distincoesConquistadas,
      progressoPercursos,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao consultar resumo da visita.', erro: error.message });
  }
};

export const marcarPontoVisitado = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const { pontoId } = req.params;
    const sessao = req.visitorSession!;

    const ponto = await PontoInteresse.findById(pontoId);
    if (!ponto || ponto.estado !== 'Publicado') {
      res.status(404).json({ mensagem: 'Ponto de interesse publicado não encontrado.' });
      return;
    }

    const jaVisitado = sessao.pontosVisitados.some((p) => String(p.pontoId) === String(ponto._id));
    if (jaVisitado) {
      res.status(200).json({
        jaVisitado: true,
        mensagem: 'Este ponto já foi registado na sua sessão.',
        totalVisitados: sessao.pontosVisitados.length,
        novasDistincoes: [],
      });
      return;
    }

    sessao.pontosVisitados.push({ pontoId: ponto._id as any, visitadoEm: new Date() });
    await PontoInteresse.findByIdAndUpdate(ponto._id, { $inc: { visitasContador: 1 } });

    const novasDistincoes = await verificarEAtribuirDistincoes(sessao);
    await sessao.save();

    res.status(201).json({
      jaVisitado: false,
      mensagem: 'Ponto marcado como visitado com sucesso!',
      totalVisitados: sessao.pontosVisitados.length,
      novasDistincoes,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao registar ponto visitado.', erro: error.message });
  }
};

export const responderDesafio = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const { desafioId } = req.params;
    const { respostaEscolhida } = req.body;
    const sessao = req.visitorSession!;

    const desafio = await Desafio.findById(desafioId);
    if (!desafio || desafio.estado !== 'Publicado') {
      res.status(404).json({ mensagem: 'Desafio publicado não encontrado.' });
      return;
    }

    if (
      respostaEscolhida === undefined ||
      typeof respostaEscolhida !== 'number' ||
      respostaEscolhida < 0 ||
      respostaEscolhida >= desafio.opcoes.length
    ) {
      res.status(400).json({ mensagem: 'Opção de resposta inválida.' });
      return;
    }

    // Apenas a primeira resposta submetida conta para a pontuação
    const respostaExistente = sessao.desafiosRespondidos.find(
      (d) => String(d.desafioId) === String(desafio._id)
    );

    if (respostaExistente) {
      res.status(409).json({
        mensagem: 'Já respondeu a este desafio nesta sessão. Apenas a primeira resposta conta para a pontuação.',
        respostaAnterior: respostaExistente,
        pontuacaoTotal: sessao.pontuacaoTotal,
      });
      return;
    }

    const correta = respostaEscolhida === desafio.respostaCorreta;
    const pontosGanhos = correta ? desafio.pontuacao : 0;

    sessao.desafiosRespondidos.push({
      desafioId: desafio._id as any,
      respostaEscolhida,
      correta,
      pontosGanhos,
      respondidoEm: new Date(),
    });
    sessao.pontuacaoTotal += pontosGanhos;

    const novasDistincoes = await verificarEAtribuirDistincoes(sessao);
    await sessao.save();

    res.status(201).json({
      correta,
      pontosGanhos,
      respostaCorreta: desafio.respostaCorreta,
      pontuacaoTotal: sessao.pontuacaoTotal,
      novasDistincoes,
      mensagem: correta
        ? `Resposta correta! Ganhou ${pontosGanhos} pontos.`
        : 'Resposta incorreta. Apenas a primeira tentativa conta para pontuação.',
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao submeter resposta do desafio.', erro: error.message });
  }
};
