import mongoose, { Document, Schema } from 'mongoose';

export interface ISatisfacao extends Document {
  sessaoId: mongoose.Types.ObjectId;
  classificacaoGlobal: number;
  clarezaConteudos: number;
  comentario?: string;
  dataResposta: Date;
}

const SatisfacaoSchema = new Schema<ISatisfacao>({
  sessaoId: { type: Schema.Types.ObjectId, ref: 'VisitorSession', required: true, unique: true },
  classificacaoGlobal: { type: Number, required: true, min: 1, max: 5 },
  clarezaConteudos: { type: Number, required: true, min: 1, max: 5 },
  comentario: { type: String, trim: true, default: '' },
  dataResposta: { type: Date, default: Date.now },
});

export const Satisfacao = mongoose.model<ISatisfacao>('Satisfacao', SatisfacaoSchema);
