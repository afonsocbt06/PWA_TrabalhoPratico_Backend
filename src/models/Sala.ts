import mongoose, { Document, Schema } from 'mongoose';

export interface ISala extends Document {
  nome: string;
  piso: string;
  descricao: string;
  ordem: number;
  imagemUrl?: string;
  estado: 'Publicado' | 'Rascunho';
}

const SalaSchema = new Schema<ISala>(
  {
    nome: { type: String, required: true, trim: true },
    piso: { type: String, default: 'Piso 1' },
    descricao: { type: String, required: true },
    ordem: { type: Number, default: 1 },
    imagemUrl: { type: String, default: '' },
    estado: { type: String, enum: ['Publicado', 'Rascunho'], default: 'Publicado' },
  },
  { timestamps: true }
);

export const Sala = mongoose.model<ISala>('Sala', SalaSchema);
