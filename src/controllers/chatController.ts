import { Response } from 'express';
import { MensagemChat } from '../models/MensagemChat.js';
import { Notificacao } from '../models/Notificacao.js';
import { VisitorSession } from '../models/VisitorSession.js';
import { VisitorRequest } from '../middlewares/visitorMiddleware.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const obterChatVisitante = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const mensagens = await MensagemChat.find({ sessaoId: req.visitorSession!._id }).sort({ criadoEm: 1 });
    res.json(mensagens);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao carregar histórico do chat.', erro: error.message });
  }
};

export const enviarMensagemVisitante = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    const { conteudo } = req.body;
    if (!conteudo || !String(conteudo).trim()) {
      res.status(400).json({ mensagem: 'A mensagem não pode estar vazia.' });
      return;
    }

    const nomeVisitante = sessao.nomeVisitante?.trim() || `Visitante (${sessao.codigoSessao})`;

    const msg = await MensagemChat.create({
      sessaoId: sessao._id,
      remetenteTipo: 'visitante',
      remetenteNome: nomeVisitante,
      conteudo: String(conteudo).trim(),
    });

    await Notificacao.create({
      destinatarioTipo: 'equipa',
      sessaoId: sessao._id,
      tipo: 'nova_mensagem',
      titulo: `Nova mensagem de ${nomeVisitante}`,
      mensagem: msg.conteudo.slice(0, 80),
      link: `/backoffice/chat?sessao=${sessao._id}`,
    });

    res.status(201).json(msg);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao enviar mensagem.', erro: error.message });
  }
};

export const listarConversasEquipa = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const agregadas = await MensagemChat.aggregate([
      { $sort: { criadoEm: -1 } },
      {
        $group: {
          _id: '$sessaoId',
          ultimaMensagem: { $first: '$conteudo' },
          ultimaData: { $first: '$criadoEm' },
          ultimoRemetente: { $first: '$remetenteTipo' },
          totalMensagens: { $sum: 1 },
        },
      },
      { $sort: { ultimaData: -1 } },
    ]);

    const sessoes = await VisitorSession.find({ _id: { $in: agregadas.map((a) => a._id) } }).select(
      'codigoSessao nomeVisitante emailVisitante criadoEm'
    );
    const mapSessoes = new Map(sessoes.map((s) => [String(s._id), s]));

    const resultado = agregadas.map((item) => {
      const sessao = mapSessoes.get(String(item._id));
      return {
        sessaoId: item._id,
        codigoSessao: sessao?.codigoSessao || 'VISIT',
        nomeVisitante: sessao?.nomeVisitante || '',
        emailVisitante: sessao?.emailVisitante || '',
        ultimaMensagem: item.ultimaMensagem,
        ultimaData: item.ultimaData,
        ultimoRemetente: item.ultimoRemetente,
        totalMensagens: item.totalMensagens,
      };
    });

    res.json(resultado);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar conversas.', erro: error.message });
  }
};

export const obterMensagensSessaoEquipa = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const mensagens = await MensagemChat.find({ sessaoId: req.params.sessaoId }).sort({ criadoEm: 1 });
    res.json(mensagens);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao carregar mensagens da conversa.', erro: error.message });
  }
};

export const responderEquipa = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessaoId } = req.params;
    const { conteudo } = req.body;
    const user = req.user!;

    if (!conteudo || !String(conteudo).trim()) {
      res.status(400).json({ mensagem: 'A mensagem não pode estar vazia.' });
      return;
    }

    const sessao = await VisitorSession.findById(sessaoId);
    if (!sessao) {
      res.status(404).json({ mensagem: 'Sessão de visitante não encontrada.' });
      return;
    }

    const msg = await MensagemChat.create({
      sessaoId: sessao._id,
      remetenteTipo: 'equipa',
      remetenteNome: `${user.nome} (${user.perfil})`,
      remetenteUserId: user._id,
      conteudo: String(conteudo).trim(),
    });

    await Notificacao.create({
      destinatarioTipo: 'visitante',
      sessaoId: sessao._id,
      tipo: 'nova_mensagem',
      titulo: `Resposta de ${user.nome}`,
      mensagem: msg.conteudo.slice(0, 80),
      link: '/apoio',
    });

    res.status(201).json(msg);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao responder ao visitante.', erro: error.message });
  }
};
