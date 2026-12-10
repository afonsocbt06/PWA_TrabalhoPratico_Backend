import { Response } from 'express';
import crypto from 'crypto';
import { Encomenda, EstadoEncomenda } from '../models/Encomenda.js';
import { Produto } from '../models/Produto.js';
import { Notificacao } from '../models/Notificacao.js';
import { VisitorRequest } from '../middlewares/visitorMiddleware.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const criarEncomenda = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const sessao = req.visitorSession!;
    const { nomeCliente, emailCliente, itens } = req.body;

    if (!nomeCliente || !emailCliente || !Array.isArray(itens) || itens.length === 0) {
      res.status(400).json({ mensagem: 'Nome, email e pelo menos um produto são obrigatórios.' });
      return;
    }

    const itensValidados: {
      produtoId: any;
      nome: string;
      precoUnitario: number;
      quantidade: number;
    }[] = [];

    let totalCalculado = 0;

    for (const item of itens) {
      const qtd = Number(item.quantidade);
      if (!item.produtoId || !Number.isInteger(qtd) || qtd <= 0) {
        res.status(400).json({ mensagem: 'Quantidade inválida para um dos produtos.' });
        return;
      }

      const produto = await Produto.findById(item.produtoId);
      if (!produto || produto.estado !== 'Publicado') {
        res.status(404).json({ mensagem: 'Produto não disponível na loja.' });
        return;
      }

      if (qtd > produto.stock) {
        res.status(400).json({
          mensagem: `Stock insuficiente para "${produto.nome}". Disponível: ${produto.stock}.`,
        });
        return;
      }

      itensValidados.push({
        produtoId: produto._id,
        nome: produto.nome,
        precoUnitario: produto.preco,
        quantidade: qtd,
      });

      totalCalculado += produto.preco * qtd;
    }

    const codigo = `ENC-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const stockDeduzido: { produtoId: string; quantidade: number }[] = [];

    try {
      for (const item of itensValidados) {
        const updated = await Produto.findOneAndUpdate(
          { _id: item.produtoId, stock: { $gte: item.quantidade } },
          { $inc: { stock: -item.quantidade } },
          { new: true }
        );
        if (!updated) {
          throw new Error(`Stock insuficiente ao confirmar "${item.nome}".`);
        }
        stockDeduzido.push({ produtoId: String(item.produtoId), quantidade: item.quantidade });
      }

      const encomenda = await Encomenda.create({
        codigo,
        sessaoId: sessao._id,
        nomeCliente,
        emailCliente,
        itens: itensValidados,
        total: Number(totalCalculado.toFixed(2)),
        estado: 'confirmada',
        pagamentoSimulado: true,
      });

      await Notificacao.create({
        destinatarioTipo: 'equipa',
        tipo: 'nova_encomenda',
        titulo: `Nova encomenda ${codigo}`,
        mensagem: `${nomeCliente} efetuou uma encomenda de ${encomenda.total.toFixed(2)} €.`,
        link: '/backoffice/loja',
      }).catch(() => {});

      res.status(201).json({
        mensagem: 'Encomenda confirmada com sucesso! Levantamento no balcão do museu.',
        encomenda,
      });
    } catch (error: any) {
      for (const item of stockDeduzido) {
        await Produto.updateOne({ _id: item.produtoId }, { $inc: { stock: item.quantidade } });
      }
      const semStock = String(error.message).startsWith('Stock insuficiente');
      res.status(semStock ? 409 : 500).json({
        mensagem: semStock ? error.message : 'Erro ao criar encomenda.',
        erro: error.message,
      });
    }
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar encomenda.', erro: error.message });
  }
};

export const minhasEncomendas = async (req: VisitorRequest, res: Response): Promise<void> => {
  try {
    const encomendas = await Encomenda.find({ sessaoId: req.visitorSession!._id }).sort({ criadoEm: -1 });
    res.json(encomendas);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar as suas encomendas.', erro: error.message });
  }
};

export const listarEncomendas = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { estado, dataInicio, dataFim, search, page = '1', limit = '20' } = req.query;
    const filtro: any = {};

    if (estado) filtro.estado = estado;
    if (search) {
      filtro.$or = [
        { codigo: { $regex: search, $options: 'i' } },
        { nomeCliente: { $regex: search, $options: 'i' } },
        { emailCliente: { $regex: search, $options: 'i' } },
      ];
    }
    if (dataInicio || dataFim) {
      filtro.criadoEm = {};
      if (dataInicio) filtro.criadoEm.$gte = new Date(String(dataInicio));
      if (dataFim) {
        const end = new Date(String(dataFim));
        end.setHours(23, 59, 59, 999);
        filtro.criadoEm.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));

    const [dados, total] = await Promise.all([
      Encomenda.find(filtro)
        .populate('sessaoId', 'codigoSessao')
        .sort({ criadoEm: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Encomenda.countDocuments(filtro),
    ]);

    res.json({ dados, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar encomendas.', erro: error.message });
  }
};

export const atualizarEstadoEncomenda = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { estado } = req.body as { estado: EstadoEncomenda };
    if (!['confirmada', 'pronta_levantamento', 'entregue'].includes(estado)) {
      res.status(400).json({ mensagem: 'Estado inválido.' });
      return;
    }

    const encomenda = await Encomenda.findById(req.params.id);
    if (!encomenda) {
      res.status(404).json({ mensagem: 'Encomenda não encontrada.' });
      return;
    }

    const estadoAnterior = encomenda.estado;
    encomenda.estado = estado;
    await encomenda.save();

    if (estado === 'pronta_levantamento' && estadoAnterior !== 'pronta_levantamento') {
      await Notificacao.create({
        destinatarioTipo: 'visitante',
        sessaoId: encomenda.sessaoId,
        tipo: 'encomenda_pronta',
        titulo: `Encomenda ${encomenda.codigo} pronta!`,
        mensagem: 'A sua encomenda já está pronta para levantamento no balcão do museu.',
        link: '/loja',
      });
    }

    res.json({ mensagem: 'Estado da encomenda atualizado com sucesso.', encomenda });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar encomenda.', erro: error.message });
  }
};
