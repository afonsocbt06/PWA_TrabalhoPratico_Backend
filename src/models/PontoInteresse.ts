import mongoose, { Document, Schema } from 'mongoose';

export interface ILayoutConfig {
  modelo: 'destaque' | 'lado_a_lado';
  ordemSeccoes: string[];
  seccoesAtivas: {
    galeria: boolean;
    video: boolean;
    documentos: boolean;
    desafio: boolean;
  };
}

export interface IPontoInteresse extends Document {
  titulo: string;
  autor?: string;
  sala: mongoose.Types.ObjectId;
  categoria: string;
  descricao: string;
  imagemUrl: string;
  galeria: string[];
  documentosPdf: { nome: string; url: string }[];
  videoUrl?: string;
  audioUrl?: string;
  estado: 'Publicado' | 'Rascunho';
  layoutConfig: ILayoutConfig;
  codigoQR: string;
  visitasContador: number;
}

const PontoInteresseSchema = new Schema<IPontoInteresse>(
  {
    titulo: { type: String, required: true, trim: true },
    autor: { type: String, default: 'Autor Desconhecido' },
    sala: { type: Schema.Types.ObjectId, ref: 'Sala', required: true },
    categoria: { type: String, required: true, trim: true },
    descricao: { type: String, required: true },
    imagemUrl: { type: String, default: '' },
    galeria: { type: [String], default: [] },
    documentosPdf: {
      type: [{ nome: { type: String, required: true }, url: { type: String, required: true } }],
      default: [],
    },
    videoUrl: { type: String, default: '' },
    audioUrl: { type: String, default: '' },
    estado: { type: String, enum: ['Publicado', 'Rascunho'], default: 'Rascunho' },
    layoutConfig: {
      modelo: { type: String, enum: ['destaque', 'lado_a_lado'], default: 'destaque' },
      ordemSeccoes: {
        type: [String],
        default: ['descricao', 'galeria', 'video', 'documentos', 'desafio'],
      },
      seccoesAtivas: {
        galeria: { type: Boolean, default: true },
        video: { type: Boolean, default: true },
        documentos: { type: Boolean, default: true },
        desafio: { type: Boolean, default: true },
      },
    },
    codigoQR: { type: String, unique: true, required: true },
    visitasContador: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PontoInteresse = mongoose.model<IPontoInteresse>('PontoInteresse', PontoInteresseSchema);
