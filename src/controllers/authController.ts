import { Request, Response } from 'express';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import QRCode from 'qrcode';
import { User, IUser, UserRole } from '../models/User.js';
import { QrLoginToken } from '../models/QrLoginToken.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';

const gerarToken = (user: IUser): string => {
  const secret = process.env.JWT_SECRET || 'super_segredo_jwt_museu_vivo_2026';
  const expiresIn = (process.env.JWT_EXPIRES_IN || '8h') as SignOptions['expiresIn'];
  return jwt.sign({ id: user._id, perfil: user.perfil }, secret, { expiresIn });
};

export const registo = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nome, username, email, password } = req.body;

    if (!nome || !username || !email || !password) {
      res.status(400).json({ mensagem: 'Por favor, preencha todos os campos obrigatórios.' });
      return;
    }

    const existente = await User.findOne({
      $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
    });

    if (existente) {
      res.status(409).json({ mensagem: 'Nome de utilizador ou email já registado no sistema.' });
      return;
    }

    const novoUtilizador = await User.create({
      nome,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      perfil: 'Utilizador',
      estado: 'pendente',
    });

    res.status(201).json({
      mensagem: 'Registo efetuado com sucesso! A conta está pendente de aprovação por um Administrador.',
      utilizador: {
        id: novoUtilizador._id,
        nome: novoUtilizador.nome,
        username: novoUtilizador.username,
        email: novoUtilizador.email,
        perfil: novoUtilizador.perfil,
        estado: novoUtilizador.estado,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro interno ao efetuar registo.', erro: error.message });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ mensagem: 'Por favor, indique o nome de utilizador e a palavra-passe.' });
      return;
    }

    const user = await User.findOne({
      $or: [{ username: username.toLowerCase() }, { email: username.toLowerCase() }],
    }).select('+password');

    if (!user) {
      res.status(401).json({ mensagem: 'Credenciais inválidas.' });
      return;
    }

    const passwordValida = await user.compararPassword(password);
    if (!passwordValida) {
      res.status(401).json({ mensagem: 'Credenciais inválidas.' });
      return;
    }

    if (user.estado === 'pendente') {
      res.status(403).json({ mensagem: 'A sua conta ainda está pendente de aprovação pelo Administrador.' });
      return;
    }

    if (user.estado === 'rejeitado') {
      res.status(403).json({ mensagem: 'O seu acesso ao backoffice foi rejeitado ou desativado.' });
      return;
    }

    const token = gerarToken(user);

    res.json({
      mensagem: 'Login efetuado com sucesso!',
      token,
      utilizador: {
        id: user._id,
        nome: user.nome,
        username: user.username,
        email: user.email,
        perfil: user.perfil,
        fotoUrl: user.fotoUrl,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro interno ao efetuar login.', erro: error.message });
  }
};

// Gera um código QR temporário (5 min) a partir de uma sessão autenticada para iniciar sessão noutro dispositivo
export const gerarQrLogin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Token mais curto (16 bytes = 32 hex chars) para QR menos denso
    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await QrLoginToken.create({
      token,
      userId: req.user!._id,
      expiresAt,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const loginUrl = `${clientUrl}/login?qrToken=${token}`;
    const qrDataUrl = await QRCode.toDataURL(loginUrl, { width: 280, margin: 2, errorCorrectionLevel: 'M' });

    res.json({
      token,
      loginUrl,
      qrDataUrl,
      expiresAt,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao gerar código QR de login.', erro: error.message });
  }
};

export const consumirQrLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    if (!token) {
      res.status(400).json({ mensagem: 'Token QR obrigatório.' });
      return;
    }

    const qrRecord = await QrLoginToken.findOne({ token, usado: false });
    if (!qrRecord || qrRecord.expiresAt < new Date()) {
      res.status(401).json({ mensagem: 'Código QR inválido ou expirado.' });
      return;
    }

    const user = await User.findById(qrRecord.userId);
    if (!user || user.estado !== 'ativo') {
      res.status(403).json({ mensagem: 'Conta associada não se encontra ativa.' });
      return;
    }

    qrRecord.usado = true;
    await qrRecord.save();

    const jwtToken = gerarToken(user);
    res.json({
      mensagem: 'Login por QR Code efetuado com sucesso!',
      token: jwtToken,
      utilizador: {
        id: user._id,
        nome: user.nome,
        username: user.username,
        email: user.email,
        perfil: user.perfil,
        fotoUrl: user.fotoUrl,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao validar código QR.', erro: error.message });
  }
};

// Serve QR code image for a login token (public endpoint for display)
export const getQrLoginImage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      res.status(400).json({ mensagem: 'Token obrigatório.' });
      return;
    }

    const qrRecord = await QrLoginToken.findOne({ token, usado: false });
    if (!qrRecord || qrRecord.expiresAt < new Date()) {
      res.status(401).json({ mensagem: 'Código QR inválido ou expirado.' });
      return;
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const loginUrl = `${clientUrl}/login?qrToken=${token}`;
    const formato = req.query.formato === 'svg' ? 'svg' : 'png';

    if (formato === 'svg') {
      const svg = await QRCode.toString(loginUrl, { type: 'svg', width: 280, margin: 2, errorCorrectionLevel: 'M' });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.send(svg);
      return;
    }

    const buffer = await QRCode.toBuffer(loginUrl, { width: 280, margin: 2, errorCorrectionLevel: 'M' });
    res.setHeader('Content-Type', 'image/png');
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao gerar QR Code.', erro: error.message });
  }
};

export const getPerfil = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    res.json({
      id: user._id,
      nome: user.nome,
      username: user.username,
      email: user.email,
      perfil: user.perfil,
      estado: user.estado,
      fotoUrl: user.fotoUrl,
      criadoEm: user.criadoEm,
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao consultar perfil.', erro: error.message });
  }
};

export const atualizarPerfil = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome, email, fotoUrl } = req.body;
    const user = req.user!;

    if (email && email.toLowerCase() !== user.email) {
      const emailEmUso = await User.findOne({ email: email.toLowerCase() });
      if (emailEmUso) {
        res.status(409).json({ mensagem: 'Este email já está a ser utilizado por outro utilizador.' });
        return;
      }
      user.email = email.toLowerCase();
    }

    if (nome) user.nome = nome;
    if (fotoUrl !== undefined) user.fotoUrl = fotoUrl;

    await user.save();

    res.json({
      mensagem: 'Perfil atualizado com sucesso!',
      utilizador: {
        id: user._id,
        nome: user.nome,
        username: user.username,
        email: user.email,
        perfil: user.perfil,
        fotoUrl: user.fotoUrl,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar perfil.', erro: error.message });
  }
};

export const alterarPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { passwordAtual, novaPassword } = req.body;
    const user = await User.findById(req.user!._id).select('+password');

    if (!user) {
      res.status(404).json({ mensagem: 'Utilizador não encontrado.' });
      return;
    }

    if (!passwordAtual || !novaPassword) {
      res.status(400).json({ mensagem: 'Indique a palavra-passe atual e a nova palavra-passe.' });
      return;
    }

    const valida = await user.compararPassword(passwordAtual);
    if (!valida) {
      res.status(400).json({ mensagem: 'A palavra-passe atual está incorreta.' });
      return;
    }

    if (novaPassword.length < 6) {
      res.status(400).json({ mensagem: 'A nova palavra-passe deve ter pelo menos 6 caracteres.' });
      return;
    }

    user.password = novaPassword;
    await user.save();

    res.json({ mensagem: 'Palavra-passe alterada com sucesso!' });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao alterar palavra-passe.', erro: error.message });
  }
};

export const listarUtilizadores = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { estado, search, page = '1', limit = '20' } = req.query;
    const filtro: any = {};
    if (estado) filtro.estado = estado;
    if (search) {
      filtro.$or = [
        { nome: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(100, Number(limit)));

    const [dados, total] = await Promise.all([
      User.find(filtro)
        .sort({ criadoEm: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filtro),
    ]);

    res.json({ dados, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar utilizadores.', erro: error.message });
  }
};

export const listarPendentes = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pendentes = await User.find({ estado: 'pendente' }).sort({ criadoEm: -1 });
    res.json(pendentes);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao listar contas pendentes.', erro: error.message });
  }
};

export const aprovarOuRejeitarConta = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { estado, perfil } = req.body as { estado: 'ativo' | 'rejeitado'; perfil?: UserRole };

    if (!['ativo', 'rejeitado'].includes(estado)) {
      res.status(400).json({ mensagem: 'Estado inválido. Escolha "ativo" ou "rejeitado".' });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ mensagem: 'Utilizador não encontrado.' });
      return;
    }

    user.estado = estado;
    if (perfil && ['Administrador', 'Gestor', 'Utilizador'].includes(perfil)) {
      user.perfil = perfil;
    }

    await user.save();

    res.json({
      mensagem: `Conta ${estado === 'ativo' ? 'aprovada' : 'rejeitada'} com sucesso!`,
      utilizador: {
        id: user._id,
        nome: user.nome,
        username: user.username,
        email: user.email,
        perfil: user.perfil,
        estado: user.estado,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar estado da conta.', erro: error.message });
  }
};

export const criarUtilizadorPorAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome, username, email, password, perfil } = req.body;

    if (!nome || !username || !email || !password || !perfil) {
      res.status(400).json({ mensagem: 'Todos os campos são obrigatórios, incluindo o perfil.' });
      return;
    }

    const existente = await User.findOne({
      $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
    });

    if (existente) {
      res.status(409).json({ mensagem: 'Username ou email já existente.' });
      return;
    }

    const novoUser = await User.create({
      nome,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      perfil,
      estado: 'ativo',
    });

    res.status(201).json({
      mensagem: 'Utilizador criado com sucesso pelo Administrador!',
      utilizador: {
        id: novoUser._id,
        nome: novoUser.nome,
        username: novoUser.username,
        email: novoUser.email,
        perfil: novoUser.perfil,
        estado: novoUser.estado,
      },
    });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao criar utilizador.', erro: error.message });
  }
};

export const atualizarPerfilUtilizador = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { perfil, estado } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ mensagem: 'Utilizador não encontrado.' });
      return;
    }

    if (perfil && ['Administrador', 'Gestor', 'Utilizador'].includes(perfil)) {
      user.perfil = perfil;
    }
    if (estado && ['pendente', 'ativo', 'rejeitado'].includes(estado)) {
      user.estado = estado;
    }

    await user.save();
    res.json({ mensagem: 'Utilizador atualizado com sucesso.', utilizador: user });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar utilizador.', erro: error.message });
  }
};
