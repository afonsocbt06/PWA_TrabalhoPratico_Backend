import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { User } from '../models/User.js';
import { Sala } from '../models/Sala.js';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { Desafio } from '../models/Desafio.js';
import { Percurso } from '../models/Percurso.js';
import { Produto } from '../models/Produto.js';
import { VisitorSession } from '../models/VisitorSession.js';
import { Encomenda } from '../models/Encomenda.js';
import { Satisfacao } from '../models/Satisfacao.js';
import { MensagemChat } from '../models/MensagemChat.js';
import { Notificacao } from '../models/Notificacao.js';

const TEST_DB_URI = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/museu_vivo_test';

describe('API Museu Vivo - Testes Automatizados Obrigatórios', () => {
  let adminToken = '';
  let gestorToken = '';
  let utilizadorToken = '';
  let salaId = '';
  let pontoPublicadoId = '';
  let pontoRascunhoId = '';
  let desafioId = '';
  let produtoId = '';
  let visitorCode = '';

  beforeAll(async () => {
    await mongoose.connect(TEST_DB_URI);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Sala.deleteMany({}),
      PontoInteresse.deleteMany({}),
      Desafio.deleteMany({}),
      Percurso.deleteMany({}),
      Produto.deleteMany({}),
      VisitorSession.deleteMany({}),
      Encomenda.deleteMany({}),
      Satisfacao.deleteMany({}),
      MensagemChat.deleteMany({}),
      Notificacao.deleteMany({}),
    ]);

    await User.create([
      { nome: 'Admin', username: 'admin', email: 'admin@test.pt', password: 'password123', perfil: 'Administrador', estado: 'ativo' },
      { nome: 'Gestor', username: 'gestor', email: 'gestor@test.pt', password: 'password123', perfil: 'Gestor', estado: 'ativo' },
      { nome: 'Colaborador', username: 'colab', email: 'colab@test.pt', password: 'password123', perfil: 'Utilizador', estado: 'ativo' },
      { nome: 'Pendente', username: 'pend', email: 'pend@test.pt', password: 'password123', perfil: 'Utilizador', estado: 'pendente' },
    ]);

    const resAdmin = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'password123' });
    adminToken = resAdmin.body.token;

    const resGestor = await request(app).post('/api/auth/login').send({ username: 'gestor', password: 'password123' });
    gestorToken = resGestor.body.token;

    const resColab = await request(app).post('/api/auth/login').send({ username: 'colab', password: 'password123' });
    utilizadorToken = resColab.body.token;

    const sala = await Sala.create({ nome: 'Sala Teste', piso: 'Piso 1', descricao: 'Desc', estado: 'Publicado' });
    salaId = String(sala._id);

    const pontoPub = await PontoInteresse.create({
      titulo: 'Obra Pública',
      sala: sala._id,
      categoria: 'Pintura',
      descricao: 'Obra visível a visitantes',
      estado: 'Publicado',
      codigoQR: 'QR-PUB-01',
    });
    pontoPublicadoId = String(pontoPub._id);

    const pontoDraft = await PontoInteresse.create({
      titulo: 'Obra Rascunho',
      sala: sala._id,
      categoria: 'Escultura',
      descricao: 'Ainda em rascunho',
      estado: 'Rascunho',
      codigoQR: 'QR-DFT-02',
    });
    pontoRascunhoId = String(pontoDraft._id);

    const desafio = await Desafio.create({
      pontoId: pontoPub._id,
      pergunta: 'Qual é a resposta correta?',
      opcoes: ['Errada', 'Correta', 'Outra'],
      respostaCorreta: 1,
      pontuacao: 50,
      estado: 'Publicado',
    });
    desafioId = String(desafio._id);

    await Percurso.create({
      nome: 'Percurso Teste',
      descricao: 'Rota teste',
      duracaoEstimada: 20,
      pontos: [pontoPub._id],
      estado: 'Publicado',
      distincaoVirtual: { titulo: 'Explorador Teste', descricao: 'Concluiu rota' },
    });

    const produto = await Produto.create({
      nome: 'Catálogo Teste',
      descricao: 'Livro do museu',
      categoria: 'Livros',
      preco: 15,
      stock: 3,
      estado: 'Publicado',
    });
    produtoId = String(produto._id);

    const visitaRes = await request(app).post('/api/visita/iniciar');
    visitorCode = visitaRes.body.codigoSessao;
  });

  it('1. Autenticação e permissões (RBAC): bloqueia contas pendentes e restringe publicação/administração', async () => {
    // Conta pendente não pode fazer login
    const pendLogin = await request(app).post('/api/auth/login').send({ username: 'pend', password: 'password123' });
    expect(pendLogin.status).toBe(403);

    // Registo público cria Utilizador em estado pendente
    const regRes = await request(app).post('/api/auth/registo').send({
      nome: 'Novo',
      username: 'novo_user',
      email: 'novo@test.pt',
      password: 'password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.utilizador.perfil).toBe('Utilizador');
    expect(regRes.body.utilizador.estado).toBe('pendente');

    // Gestor não pode aceder a rota exclusiva de Administrador
    const gestorPendentes = await request(app)
      .get('/api/auth/pendentes')
      .set('Authorization', `Bearer ${gestorToken}`);
    expect(gestorPendentes.status).toBe(403);

    // Utilizador não pode publicar ponto nem criar diretamente como Publicado
    const colabCreate = await request(app)
      .post('/api/pontos')
      .set('Authorization', `Bearer ${utilizadorToken}`)
      .send({
        titulo: 'Tentativa Publicar',
        sala: salaId,
        categoria: 'Pintura',
        descricao: 'Desc',
        estado: 'Publicado',
      });
    expect(colabCreate.status).toBe(201);
    expect(colabCreate.body.ponto.estado).toBe('Rascunho');

    const colabPublish = await request(app)
      .put(`/api/pontos/${pontoRascunhoId}`)
      .set('Authorization', `Bearer ${utilizadorToken}`)
      .send({ estado: 'Publicado' });
    expect(colabPublish.status).toBe(403);

    // Admin consegue aprovar pendentes
    const adminPendentes = await request(app)
      .get('/api/auth/pendentes')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminPendentes.status).toBe(200);
    expect(adminPendentes.body.length).toBeGreaterThanOrEqual(1);
  });

  it('2. Acesso a conteúdos publicados: visitantes não podem consultar conteúdos em rascunho', async () => {
    const listaPublica = await request(app).get('/api/pontos');
    expect(listaPublica.status).toBe(200);
    expect(listaPublica.body.dados.length).toBe(1);
    expect(listaPublica.body.dados[0].titulo).toBe('Obra Pública');

    const acessoRascunho = await request(app).get(`/api/pontos/${pontoRascunhoId}`);
    expect(acessoRascunho.status).toBe(403);

    // Staff autenticado consegue consultar rascunhos
    const acessoStaff = await request(app)
      .get(`/api/pontos/${pontoRascunhoId}`)
      .set('Authorization', `Bearer ${gestorToken}`);
    expect(acessoStaff.status).toBe(200);
    expect(acessoStaff.body.titulo).toBe('Obra Rascunho');
  });

  it('3. Gamificação sem duplicação: apenas a 1.ª resposta pontua e ponto visitado não duplica', async () => {
    // Marcar ponto visitado 2x não duplica contagem
    const vis1 = await request(app)
      .post(`/api/visita/pontos/${pontoPublicadoId}/visitar`)
      .set('x-visitor-session', visitorCode);
    expect(vis1.status).toBe(201);
    expect(vis1.body.totalVisitados).toBe(1);

    const vis2 = await request(app)
      .post(`/api/visita/pontos/${pontoPublicadoId}/visitar`)
      .set('x-visitor-session', visitorCode);
    expect(vis2.status).toBe(200);
    expect(vis2.body.jaVisitado).toBe(true);
    expect(vis2.body.totalVisitados).toBe(1);

    // 1.ª resposta correta atribui 50 pontos e conclui o percurso
    const ans1 = await request(app)
      .post(`/api/visita/desafios/${desafioId}/responder`)
      .set('x-visitor-session', visitorCode)
      .send({ respostaEscolhida: 1 });
    expect(ans1.status).toBe(201);
    expect(ans1.body.correta).toBe(true);
    expect(ans1.body.pontuacaoTotal).toBe(50);
    expect(ans1.body.novasDistincoes.length).toBe(1);

    // 2.ª tentativa no mesmo desafio deve ser bloqueada (409)
    const ans2 = await request(app)
      .post(`/api/visita/desafios/${desafioId}/responder`)
      .set('x-visitor-session', visitorCode)
      .send({ respostaEscolhida: 1 });
    expect(ans2.status).toBe(409);
    expect(ans2.body.pontuacaoTotal).toBe(50);
  });

  it('4. Validação de encomendas e stock: impede quantidades inválidas, stock insuficiente e calcula total no servidor', async () => {
    // Quantidade inválida (0)
    const invQtd = await request(app)
      .post('/api/encomendas')
      .set('x-visitor-session', visitorCode)
      .send({
        nomeCliente: 'Maria',
        emailCliente: 'maria@test.pt',
        itens: [{ produtoId, quantidade: 0 }],
      });
    expect(invQtd.status).toBe(400);

    // Quantidade acima do stock disponível (stock = 3, pede 5)
    const overStock = await request(app)
      .post('/api/encomendas')
      .set('x-visitor-session', visitorCode)
      .send({
        nomeCliente: 'Maria',
        emailCliente: 'maria@test.pt',
        itens: [{ produtoId, quantidade: 5 }],
      });
    expect(overStock.status).toBe(400);

    // Compra válida de 2 unidades (preço real 15 => total 30, stock passa para 1)
    const okOrder = await request(app)
      .post('/api/encomendas')
      .set('x-visitor-session', visitorCode)
      .send({
        nomeCliente: 'Maria',
        emailCliente: 'maria@test.pt',
        itens: [{ produtoId, quantidade: 2 }],
      });
    expect(okOrder.status).toBe(201);
    expect(okOrder.body.encomenda.total).toBe(30);

    const prodAfter = await Produto.findById(produtoId);
    expect(prodAfter?.stock).toBe(1);
  });
});
