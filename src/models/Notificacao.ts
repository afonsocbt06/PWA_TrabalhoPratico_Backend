import mongoose, { Document, Schema } from 'mongoose';

export interface INotificacao extends Document {
  destinatarioTipo: 'equipa' | 'visitante';
  sessaoId?: mongoose.Types.ObjectId;
  tipo: 'nova_mensagem' | 'nova_encomenda' | 'encomenda_pronta';
  titulo: string;
  mensagem: string;
  link?: string;
  lidaPor: string[];
  criadoEm: Date;
}

const NotificacaoSchema = new Schema<INotificacao>(
  {
    destinatarioTipo: { type: String, enum: ['equipa', 'visitante'], required: true },
    sessaoId: { type: Schema.Types.ObjectId, ref: 'VisitorSession' },
    tipo: { type: String, enum: ['nova_mensagem', 'nova_encomenda', 'encomenda_pronta'], required: true },
    titulo: { type: String, required: true },
    mensagem: { type: String, required: true },
    link: { type: String, default: '' },
    lidaPor: { type: [String], default: [] },
  },
  { timestamps: { createdAt: 'criadoEm', updatedAt: false } }
);

export const Notificacao = mongoose.model<INotificacao>('Notificacao', NotificacaoSchema);
