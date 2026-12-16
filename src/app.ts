import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './config/swagger.js';

import authRoutes from './routes/authRoutes.js';
import museumRoutes from './routes/museumRoutes.js';
import salaRoutes from './routes/salaRoutes.js';
import pontoRoutes from './routes/pontoRoutes.js';
import percursoRoutes from './routes/percursoRoutes.js';
import desafioRoutes from './routes/desafioRoutes.js';
import visitaRoutes from './routes/visitaRoutes.js';
import satisfacaoRoutes from './routes/satisfacaoRoutes.js';
import produtoRoutes from './routes/produtoRoutes.js';
import encomendaRoutes from './routes/encomendaRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import notificacaoRoutes from './routes/notificacaoRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

const app = express();
const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origem não permitida pelo CORS.'));
      }
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(uploadsDir));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    servico: 'API Museu Vivo',
    versao: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/museu', museumRoutes);
app.use('/api/salas', salaRoutes);
app.use('/api/pontos', pontoRoutes);
app.use('/api/percursos', percursoRoutes);
app.use('/api/desafios', desafioRoutes);
app.use('/api/visita', visitaRoutes);
app.use('/api/satisfacao', satisfacaoRoutes);
app.use('/api/produtos', produtoRoutes);
app.use('/api/encomendas', encomendaRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notificacoes', notificacaoRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/upload', uploadRoutes);

app.use((err: any, _req: Request, res: Response, _next: any) => {
  res.status(400).json({ mensagem: err.message || 'Erro ao processar pedido.' });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ mensagem: 'Rota da API não encontrada.' });
});

export default app;
