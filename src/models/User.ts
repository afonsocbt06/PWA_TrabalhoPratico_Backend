import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'Administrador' | 'Gestor' | 'Utilizador';
export type UserStatus = 'pendente' | 'ativo' | 'rejeitado';

export interface IUser extends Document {
  nome: string;
  username: string;
  email: string;
  password: string;
  perfil: UserRole;
  estado: UserStatus;
  fotoUrl?: string;
  criadoEm: Date;
  atualizadoEm: Date;
  compararPassword(passwordCandidata: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    nome: {
      type: String,
      required: [true, 'O nome é obrigatório'],
      trim: true,
    },
    username: {
      type: String,
      required: [true, 'O nome de utilizador é obrigatório'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'O username deve ter pelo menos 3 caracteres'],
    },
    email: {
      type: String,
      required: [true, 'O email é obrigatório'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Formato de email inválido'],
    },
    password: {
      type: String,
      required: [true, 'A palavra-passe é obrigatória'],
      minlength: [6, 'A palavra-passe deve ter pelo menos 6 caracteres'],
      select: false, // Por segurança, não devolve a password por defeito nas queries
    },
    perfil: {
      type: String,
      enum: ['Administrador', 'Gestor', 'Utilizador'],
      default: 'Utilizador',
    },
    estado: {
      type: String,
      enum: ['pendente', 'ativo', 'rejeitado'],
      default: 'pendente', // Novos registos ficam pendentes de aprovação pelo Admin
    },
    fotoUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
  }
);

// Hash automático da password antes de guardar no banco
UserSchema.pre<IUser>('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Método para verificar password no login
UserSchema.methods.compararPassword = async function (passwordCandidata: string): Promise<boolean> {
  return bcrypt.compare(passwordCandidata, this.password);
};

export const User = mongoose.model<IUser>('User', UserSchema);
