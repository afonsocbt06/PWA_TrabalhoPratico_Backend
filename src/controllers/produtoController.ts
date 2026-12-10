import { Response } from 'express';
import { Produto } from '../models/Produto.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

export const listarProdutos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      categoria,
      estado,
      search,
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '20',
    } = req.query;

    const isStaff = !!req.user;
    const filtro: any = {};

    if (!isStaff) {
      filtro.estado = 'Publicado';
    } else if (estado) {
      filtro.estado = estado;
    }

    if (categoria) filtro.categoria = categoria;
    if (search) {
      filtro.$or = [
        { nome: { $regex: search, $options: 'i' } },
        { descricao: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));
    const sortDir = order === 'asc' ? 1 : -1;

    const [dados, total] = await Promise.all([
      Produto.find(filtro)
        .sort({ [String(sortBy)]: sortDir })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Produto.countDocuments(filtro),
    ]);

    res.json({ dados, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar produtos.', erro: error.message });
  }
};

export const obterProduto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const produto = await Produto.findById(req.params.id);
    if (!produto) {
      res.status(404).json({ mensagem: 'Produto não encontrado.' });
      return;
    }
    if (!req.user && produto.estado !== 'Publicado') {
      res.status(403).json({ mensagem: 'Produto não publicado.' });
      return;
    }
    res.json(produto);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao consultar produto.', erro: error.message });
  }
};

export const criarProduto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome, descricao, categoria, imagemUrl, preco, stock, estado } = req.body;

    if (!nome || !descricao || !categoria || preco === undefined || stock === undefined) {
      res.status(400).json({ mensagem: 'Nome, descrição, categoria, preço e stock são obrigatórios.' });
      return;
    }

    if (Number(preco) < 0 || Number(stock) < 0) {
      res.status(400).json({ mensagem: 'Preço e stock não podem ser negativos.' });
      return;
    }

    const estadoFinal = req.user!.perfil === 'Utilizador' ? 'Rascunho' : estado || 'Rascunho';

    const produto = await Produto.create({
      nome,
      descricao,
      categoria,
      imagemUrl,
      preco: Number(preco),
      stock: Number(stock),
      estado: estadoFinal,
    });

    res.status(201).json({ mensagem: 'Produto criado com sucesso.', produto });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar produto.', erro: error.message });
  }
};

export const atualizarProduto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const produto = await Produto.findById(req.params.id);
    if (!produto) {
      res.status(404).json({ mensagem: 'Produto não encontrado.' });
      return;
    }

    const { nome, descricao, categoria, imagemUrl, preco, stock, estado } = req.body;

    if (req.user!.perfil === 'Utilizador') {
      if (produto.estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Produtos publicados só podem ser alterados por Gestores ou Administradores.' });
        return;
      }
      if (estado === 'Publicado') {
        res.status(403).json({ mensagem: 'Apenas Gestores ou Administradores podem publicar produtos.' });
        return;
      }
    }

    if (nome) produto.nome = nome;
    if (descricao) produto.descricao = descricao;
    if (categoria) produto.categoria = categoria;
    if (imagemUrl !== undefined) produto.imagemUrl = imagemUrl;
    if (preco !== undefined) {
      if (Number(preco) < 0) {
        res.status(400).json({ mensagem: 'Preço inválido.' });
        return;
      }
      produto.preco = Number(preco);
    }
    if (stock !== undefined) {
      if (Number(stock) < 0) {
        res.status(400).json({ mensagem: 'Stock inválido.' });
        return;
      }
      produto.stock = Number(stock);
    }
    if (estado && ['Publicado', 'Rascunho'].includes(estado)) {
      produto.estado = estado;
    }

    await produto.save();
    res.json({ mensagem: 'Produto atualizado com sucesso.', produto });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar produto.', erro: error.message });
  }
};

export const removerProduto = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const produto = await Produto.findByIdAndDelete(req.params.id);
    if (!produto) {
      res.status(404).json({ mensagem: 'Produto não encontrado.' });
      return;
    }
    res.json({ mensagem: 'Produto removido com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao remover produto.', erro: error.message });
  }
};
