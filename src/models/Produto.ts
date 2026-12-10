import mongoose, { Document, Schema } from 'mongoose';

export interface IProduto extends Document {
  nome: string;
  descricao: string;
  categoria: string;
  imagemUrl: string;
  preco: number;
  stock: number;
  estado: 'Publicado' | 'Rascunho';
}

const ProdutoSchema = new Schema<IProduto>(
  {
    nome: { type: String, required: true, trim: true },
    descricao: { type: String, required: true },
    categoria: { type: String, required: true, trim: true },
    imagemUrl: { type: String, default: '' },
    preco: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    estado: { type: String, enum: ['Publicado', 'Rascunho'], default: 'Rascunho' },
  },
  { timestamps: true }
);

export const Produto = mongoose.model<IProduto>('Produto', ProdutoSchema);
