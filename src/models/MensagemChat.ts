import mongoose, { Document, Schema } from 'mongoose';

export interface IMensagemChat extends Document {
  sessaoId: mongoose.Types.ObjectId;
  remetenteTipo: 'visitante' | 'equipa';
  remetenteNome: string;
  remetenteUserId?: mongoose.Types.ObjectId;
  conteudo: string;
  criadoEm: Date;
}

const MensagemChatSchema = new Schema<IMensagemChat>(
  {
    sessaoId: { type: Schema.Types.ObjectId, ref: 'VisitorSession', required: true, index: true },
    remetenteTipo: { type: String, enum: ['visitante', 'equipa'], required: true },
    remetenteNome: { type: String, required: true },
    remetenteUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    conteudo: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: 'criadoEm', updatedAt: false } }
);

export const MensagemChat = mongoose.model<IMensagemChat>('MensagemChat', MensagemChatSchema);
