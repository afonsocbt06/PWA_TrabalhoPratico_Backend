import mongoose, { Document, Schema } from 'mongoose';

export interface IVisitorSession extends Document {
  codigoSessao: string;
  nomeVisitante?: string;
  emailVisitante?: string;
  pontosVisitados: { pontoId: mongoose.Types.ObjectId; visitadoEm: Date }[];
  desafiosRespondidos: {
    desafioId: mongoose.Types.ObjectId;
    respostaEscolhida: number;
    correta: boolean;
    pontosGanhos: number;
    respondidoEm: Date;
  }[];
  pontuacaoTotal: number;
  distincoesConquistadas: {
    percursoId: mongoose.Types.ObjectId;
    titulo: string;
    conquistadaEm: Date;
  }[];
  criadoEm: Date;
}

const VisitorSessionSchema = new Schema<IVisitorSession>(
  {
    codigoSessao: { type: String, unique: true, required: true },
    nomeVisitante: { type: String, trim: true, default: '' },
    emailVisitante: { type: String, trim: true, lowercase: true, default: '' },
    pontosVisitados: [
      {
        pontoId: { type: Schema.Types.ObjectId, ref: 'PontoInteresse', required: true },
        visitadoEm: { type: Date, default: Date.now },
      },
    ],
    desafiosRespondidos: [
      {
        desafioId: { type: Schema.Types.ObjectId, ref: 'Desafio', required: true },
        respostaEscolhida: { type: Number, required: true },
        correta: { type: Boolean, required: true },
        pontosGanhos: { type: Number, required: true },
        respondidoEm: { type: Date, default: Date.now },
      },
    ],
    pontuacaoTotal: { type: Number, default: 0 },
    distincoesConquistadas: [
      {
        percursoId: { type: Schema.Types.ObjectId, ref: 'Percurso', required: true },
        titulo: { type: String, required: true },
        conquistadaEm: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } }
);

export const VisitorSession = mongoose.model<IVisitorSession>('VisitorSession', VisitorSessionSchema);
