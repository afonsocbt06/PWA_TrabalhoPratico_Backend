import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/museu_vivo';
    await mongoose.connect(mongoUri);
    console.log('✅ Conexão ao MongoDB estabelecida com sucesso.');
  } catch (error) {
    console.error('❌ Erro na conexão ao MongoDB:', error);
    process.exit(1);
  }
};
