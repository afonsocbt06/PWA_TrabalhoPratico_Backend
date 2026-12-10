import mongoose, { Document, Schema } from 'mongoose';

export type EstadoEncomenda = 'confirmada' | 'pronta_levantamento' | 'entregue';

export interface IEncomenda extends Document {
  codigo: string;
  sessaoId: mongoose.Types.ObjectId;
  nomeCliente: string;
  emailCliente: string;
  itens: {
    produtoId: mongoose.Types.ObjectId;
    nome: string;
    precoUnitario: number;
    quantidade: number;
  }[];
  total: number;
  estado: EstadoEncomenda;
  pagamentoSimulado: boolean;
  criadoEm: Date;
}

const EncomendaSchema = new Schema<IEncomenda>(
  {
    codigo: { type: String, unique: true, required: true },
    sessaoId: { type: Schema.Types.ObjectId, ref: 'VisitorSession', required: true },
    nomeCliente: { type: String, required: true, trim: true },
    emailCliente: { type: String, required: true, trim: true, lowercase: true },
    itens: [
      {
        produtoId: { type: Schema.Types.ObjectId, ref: 'Produto', required: true },
        nome: { type: String, required: true },
        precoUnitario: { type: Number, required: true, min: 0 },
        quantidade: { type: Number, required: true, min: 1 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    estado: {
      type: String,
      enum: ['confirmada', 'pronta_levantamento', 'entregue'],
      default: 'confirmada',
    },
    pagamentoSimulado: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } }
);

export const Encomenda = mongoose.model<IEncomenda>('Encomenda', EncomendaSchema);
