import mongoose, { Document, Schema } from 'mongoose';

export interface IQrLoginToken extends Document {
  token: string;
  userId: mongoose.Types.ObjectId;
  usado: boolean;
  expiresAt: Date;
}

const QrLoginTokenSchema = new Schema<IQrLoginToken>({
  token: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  usado: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const QrLoginToken = mongoose.model<IQrLoginToken>('QrLoginToken', QrLoginTokenSchema);
