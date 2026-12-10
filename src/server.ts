import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5001;

const iniciarServidor = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Servidor backend a correr na porta ${PORT} [http://localhost:${PORT}]`);
    console.log(`📚 Documentação Swagger disponível em http://localhost:${PORT}/api/docs`);
  });
};

iniciarServidor();
