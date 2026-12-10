import mongoose, { Document, Schema } from 'mongoose';

export interface IDesafio extends Document {
  pontoId: mongoose.Types.ObjectId;
  pergunta: string;
  opcoes: string[];
  respostaCorreta: number;
  pontuacao: number;
  estado: 'Publicado' | 'Rascunho';
}

const DesafioSchema = new Schema<IDesafio>(
  {
    pontoId: { type: Schema.Types.ObjectId, ref: 'PontoInteresse', required: true },
    pergunta: { type: String, required: true, trim: true },
    opcoes: {
      type: [String],
      required: true,
      validate: {
        validator: (v: string[]) => Array.isArray(v) && v.length >= 2 && v.length <= 4,
        message: 'O desafio deve ter entre 2 e 4 opções.',
      },
    },
    respostaCorreta: {
      type: Number,
      required: true,
      validate: {
        validator: function (this: IDesafio, val: number) {
          return val >= 0 && val < (this.opcoes?.length ?? 0);
        },
        message: 'Índice da resposta correta inválido.',
      },
    },
    pontuacao: { type: Number, required: true, min: 1, default: 50 },
    estado: { type: String, enum: ['Publicado', 'Rascunho'], default: 'Rascunho' },
  },
  { timestamps: true }
);

export const Desafio = mongoose.model<IDesafio>('Desafio', DesafioSchema);
