import mongoose, { Document, Schema } from 'mongoose';

export interface IPercurso extends Document {
  nome: string;
  descricao: string;
  duracaoEstimada: number;
  pontos: mongoose.Types.ObjectId[];
  estado: 'Publicado' | 'Rascunho';
  distincaoVirtual: {
    titulo: string;
    descricao: string;
  };
}

const PercursoSchema = new Schema<IPercurso>(
  {
    nome: { type: String, required: true, trim: true },
    descricao: { type: String, required: true },
    duracaoEstimada: { type: Number, required: true, min: 1 },
    pontos: [{ type: Schema.Types.ObjectId, ref: 'PontoInteresse' }],
    estado: { type: String, enum: ['Publicado', 'Rascunho'], default: 'Rascunho' },
    distincaoVirtual: {
      titulo: { type: String, default: 'Explorador do Museu' },
      descricao: { type: String, default: 'Concluiu todos os pontos e desafios do percurso.' },
    },
  },
  { timestamps: true }
);

export const Percurso = mongoose.model<IPercurso>('Percurso', PercursoSchema);
