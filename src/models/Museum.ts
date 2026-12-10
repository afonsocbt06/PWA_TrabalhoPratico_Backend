import mongoose, { Document, Schema } from 'mongoose';

export interface IMuseum extends Document {
  nome: string;
  descricao: string;
  contactos: {
    email: string;
    telefone: string;
    morada: string;
  };
  horario: string;
  imagemUrl: string;
}

const MuseumSchema = new Schema<IMuseum>(
  {
    nome: { type: String, required: true, trim: true },
    descricao: { type: String, required: true },
    contactos: {
      email: { type: String, required: true },
      telefone: { type: String, required: true },
      morada: { type: String, required: true },
    },
    horario: { type: String, required: true },
    imagemUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Museum = mongoose.model<IMuseum>('Museum', MuseumSchema);
