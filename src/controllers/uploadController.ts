import { Request, Response } from 'express';

export const uploadFicheiro = (req: Request, res: Response): void => {
  if (!req.file) {
    res.status(400).json({ mensagem: 'Nenhum ficheiro foi enviado.' });
    return;
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({
    mensagem: 'Ficheiro carregado com sucesso.',
    url: fileUrl,
    nomeOriginal: req.file.originalname,
    mimetype: req.file.mimetype,
  });
};
