import { Request, Response } from 'express';
import { Museum } from '../models/Museum.js';

export const obterMuseu = async (_req: Request, res: Response): Promise<void> => {
  try {
    let museu = await Museum.findOne();
    if (!museu) {
      museu = await Museum.create({
        nome: 'Museu Vivo de Arte & História',
        descricao: 'Espaço cultural dedicado à preservação e divulgação do património artístico.',
        contactos: {
          email: 'geral@museuvivo.pt',
          telefone: '+351 220 123 456',
          morada: 'Largo da Galeria Nacional, n.º 12, Porto',
        },
        horario: 'Terça a Domingo: 10h00 - 18h00',
        imagemUrl: '',
      });
    }
    res.json(museu);
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao obter dados do museu.', erro: error.message });
  }
};

export const atualizarMuseu = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nome, descricao, contactos, horario, imagemUrl } = req.body;
    let museu = await Museum.findOne();

    if (!museu) {
      museu = await Museum.create({ nome, descricao, contactos, horario, imagemUrl });
    } else {
      if (nome) museu.nome = nome;
      if (descricao) museu.descricao = descricao;
      if (contactos) museu.contactos = { ...museu.contactos, ...contactos };
      if (horario) museu.horario = horario;
      if (imagemUrl !== undefined) museu.imagemUrl = imagemUrl;
      await museu.save();
    }

    res.json({ mensagem: 'Dados do museu atualizados com sucesso.', museu });
  } catch (error: any) {
    res.status(500).json({ mensagem: 'Erro ao atualizar dados do museu.', erro: error.message });
  }
};
