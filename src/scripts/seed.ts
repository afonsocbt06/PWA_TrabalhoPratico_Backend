import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Museum } from '../models/Museum.js';
import { Sala } from '../models/Sala.js';
import { PontoInteresse } from '../models/PontoInteresse.js';
import { Percurso } from '../models/Percurso.js';
import { Desafio } from '../models/Desafio.js';
import { Produto } from '../models/Produto.js';
import { VisitorSession } from '../models/VisitorSession.js';
import { Satisfacao } from '../models/Satisfacao.js';
import { Encomenda } from '../models/Encomenda.js';
import { MensagemChat } from '../models/MensagemChat.js';

dotenv.config();

const seed = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/museu_vivo';
    await mongoose.connect(mongoUri);
    console.log('🔌 Conectado ao MongoDB para seeding...');

    await Promise.all([
      User.deleteMany({}),
      Museum.deleteMany({}),
      Sala.deleteMany({}),
      PontoInteresse.deleteMany({}),
      Percurso.deleteMany({}),
      Desafio.deleteMany({}),
      Produto.deleteMany({}),
      VisitorSession.deleteMany({}),
      Satisfacao.deleteMany({}),
      Encomenda.deleteMany({}),
      MensagemChat.deleteMany({}),
    ]);

    await User.create([
      {
        nome: 'Administrador do Museu',
        username: 'admin',
        email: 'admin@museuvivo.pt',
        password: 'adminPassword123',
        perfil: 'Administrador',
        estado: 'ativo',
      },
      {
        nome: 'Dra. Teresa Bento',
        username: 'gestor',
        email: 'gestor@museuvivo.pt',
        password: 'gestorPassword123',
        perfil: 'Gestor',
        estado: 'ativo',
      },
      {
        nome: 'Carlos Santos',
        username: 'colaborador',
        email: 'colaborador@museuvivo.pt',
        password: 'userPassword123',
        perfil: 'Utilizador',
        estado: 'ativo',
      },
      {
        nome: 'Mariana Rocha',
        username: 'mrocha',
        email: 'mariana.rocha@museuvivo.pt',
        password: 'novaPassword123',
        perfil: 'Utilizador',
        estado: 'pendente',
      },
    ]);

    await Museum.create({
      nome: 'Museu Vivo de Arte & História',
      descricao:
        'Instituição cultural dedicada à preservação do património artístico português e europeu, oferecendo um guia digital interativo adaptado à visita presencial.',
      contactos: {
        email: 'geral@museuvivo.pt',
        telefone: '+351 220 123 456',
        morada: 'Largo da Galeria Nacional, n.º 12, Porto',
      },
      horario: 'Terça a Domingo: 10h00 – 18h00 (Encerra à segunda-feira)',
      imagemUrl:
        'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=1200&auto=format&fit=crop&q=80',
    });

    const salas = await Sala.create([
      {
        nome: 'Sala 1: Arte Medieval & Renascença',
        piso: 'Piso 1',
        descricao: 'Obras-primas dos séculos XV e XVI da escola portuguesa e flamenga.',
        ordem: 1,
        imagemUrl:
          'https://images.unsplash.com/photo-1577720580479-7d839d829c73?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
      },
      {
        nome: 'Sala 2: Ourivesaria & Tesouro Real',
        piso: 'Piso 1',
        descricao: 'Peças cerimoniais de ourivesaria gótica e manuelina em ouro e prata.',
        ordem: 2,
        imagemUrl:
          'https://images.unsplash.com/photo-1544967082-d9d25d867d66?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
      },
      {
        nome: 'Sala 3: Arte Ultramarina & Encontros',
        piso: 'Piso 2',
        descricao: 'Testemunhos das rotas oceânicas, biombos Namban e cerâmicas orientais.',
        ordem: 3,
        imagemUrl:
          'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
      },
    ]);

    const pontos = await PontoInteresse.create([
      {
        titulo: 'Painéis de São Vicente de Fora',
        autor: 'Nuno Gonçalves (c. 1470)',
        sala: salas[0]._id,
        categoria: 'Pintura a Óleo',
        descricao:
          'Obra-prima da pintura portuguesa do século XV que reúne 58 personalidades representativas de todas as classes sociais em torno da veneração de São Vicente.',
        imagemUrl:
          'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80',
        galeria: [
          'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=800&auto=format&fit=crop&q=80',
        ],
        videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        audioUrl: 'https://actions.google.com/sounds/v1/ambiences/museum_hall.ogg',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'destaque',
          ordemSeccoes: ['descricao', 'galeria', 'video', 'documentos', 'desafio'],
          seccoesAtivas: { galeria: true, video: true, documentos: true, desafio: true },
        },
        codigoQR: 'QR-PNT-01',
        visitasContador: 1842,
      },
      {
        titulo: 'Retrato de D. Sebastião',
        autor: 'Cristóvão de Morais (1571)',
        sala: salas[0]._id,
        categoria: 'Retrato Real',
        descricao:
          'Retrato oficial do jovem rei D. Sebastião aos 17 anos com armadura renascentista lavrada e capa de veludo carmesim.',
        imagemUrl:
          'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'lado_a_lado',
          ordemSeccoes: ['descricao', 'desafio', 'galeria', 'video', 'documentos'],
          seccoesAtivas: { galeria: true, video: false, documentos: false, desafio: true },
        },
        codigoQR: 'QR-PNT-02',
        visitasContador: 980,
      },
      {
        titulo: 'Custódia de Belém',
        autor: 'Gil Vicente (1506)',
        sala: salas[1]._id,
        categoria: 'Ourivesaria Sacra',
        descricao:
          'Mandada lavrar por D. Manuel I com o primeiro ouro vindo do Índico, representa o expoente máximo do gótico manuelino em Portugal.',
        imagemUrl:
          'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'destaque',
          ordemSeccoes: ['descricao', 'galeria', 'desafio', 'video', 'documentos'],
          seccoesAtivas: { galeria: false, video: false, documentos: false, desafio: true },
        },
        codigoQR: 'QR-PNT-03',
        visitasContador: 1410,
      },
      {
        titulo: 'Cruz Processional de D. Sancho I',
        autor: 'Oficina de Coimbra (Séc. XII)',
        sala: salas[1]._id,
        categoria: 'Ourivesaria Sacra',
        descricao:
          'Peça românica em prata dourada e filigrana com pedrarias engastadas, utilizada em cerimónias régias.',
        imagemUrl:
          'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'lado_a_lado',
          ordemSeccoes: ['descricao', 'desafio', 'galeria', 'video', 'documentos'],
          seccoesAtivas: { galeria: false, video: false, documentos: false, desafio: true },
        },
        codigoQR: 'QR-PNT-04',
        visitasContador: 654,
      },
      {
        titulo: 'Biombos Namban (Chegada dos Portugueses)',
        autor: 'Escola Kano (c. 1600)',
        sala: salas[2]._id,
        categoria: 'Arte Oriental',
        descricao:
          'Par de biombos japoneses de seis folhas que ilustram a chegada da nau do trato portuguesa ao porto de Nagasáqui.',
        imagemUrl:
          'https://images.unsplash.com/photo-1549887534-1541e9326642?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'destaque',
          ordemSeccoes: ['descricao', 'galeria', 'video', 'documentos', 'desafio'],
          seccoesAtivas: { galeria: true, video: false, documentos: false, desafio: true },
        },
        codigoQR: 'QR-PNT-05',
        visitasContador: 1120,
      },
      {
        titulo: 'Ânfora Ming de Exportação',
        autor: 'Fornos de Jingdezhen (Séc. XVI)',
        sala: salas[2]._id,
        categoria: 'Cerâmica',
        descricao:
          'Porcelana azul e branca decorada com motivos marinhos e a esfera armilar manuelina.',
        imagemUrl:
          'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&auto=format&fit=crop&q=80',
        estado: 'Publicado',
        layoutConfig: {
          modelo: 'lado_a_lado',
          ordemSeccoes: ['descricao', 'desafio', 'galeria', 'video', 'documentos'],
          seccoesAtivas: { galeria: false, video: false, documentos: false, desafio: true },
        },
        codigoQR: 'QR-PNT-06',
        visitasContador: 745,
      },
      {
        titulo: 'Máscara Cerimonial Kongo (Rascunho)',
        autor: 'Mestre Anónimo (Séc. XIX)',
        sala: salas[2]._id,
        categoria: 'Escultura',
        descricao: 'Peça em preparação para a próxima exposição temporária (visível apenas no backoffice).',
        imagemUrl:
          'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?w=800&auto=format&fit=crop&q=80',
        estado: 'Rascunho',
        codigoQR: 'QR-PNT-07',
        visitasContador: 0,
      },
    ]);

    const percursos = await Percurso.create([
      {
        nome: 'Rota dos Mestres da Arte Portuguesa',
        descricao:
          'Viagem cronológica pelas obras mais emblemáticas da pintura e ourivesaria portuguesa.',
        duracaoEstimada: 45,
        pontos: [pontos[0]._id, pontos[1]._id, pontos[2]._id, pontos[4]._id],
        estado: 'Publicado',
        distincaoVirtual: {
          titulo: 'Mestre das Belas-Artes',
          descricao: 'Concluiu toda a Rota dos Mestres e respondeu aos respetivos desafios.',
        },
      },
      {
        nome: 'Percurso das Descobertas & Tesouros',
        descricao:
          'Roteiro focado no encontro de culturas entre Portugal e o Oriente através de peças raras.',
        duracaoEstimada: 30,
        pontos: [pontos[2]._id, pontos[3]._id, pontos[4]._id, pontos[5]._id],
        estado: 'Publicado',
        distincaoVirtual: {
          titulo: 'Navegador do Património',
          descricao: 'Completou o Percurso das Descobertas & Tesouros.',
        },
      },
    ]);

    const desafios = await Desafio.create([
      {
        pontoId: pontos[0]._id,
        pergunta: 'Quantas figuras humanas compõem o conjunto dos Painéis de São Vicente?',
        opcoes: ['24 figuras', '58 figuras', '12 figuras', '100 figuras'],
        respostaCorreta: 1,
        pontuacao: 50,
        estado: 'Publicado',
      },
      {
        pontoId: pontos[1]._id,
        pergunta: 'Que idade tinha D. Sebastião quando foi retratado por Cristóvão de Morais?',
        opcoes: ['12 anos', '17 anos', '25 anos', '30 anos'],
        respostaCorreta: 1,
        pontuacao: 50,
        estado: 'Publicado',
      },
      {
        pontoId: pontos[2]._id,
        pergunta: 'Com que material precioso foi lavrada a Custódia de Belém?',
        opcoes: ['Prata de Potosí', 'Primeiro ouro vindo do Índico', 'Bronze florentino'],
        respostaCorreta: 1,
        pontuacao: 60,
        estado: 'Publicado',
      },
      {
        pontoId: pontos[4]._id,
        pergunta: 'Que porto japonês é retratado nos Biombos Namban da coleção?',
        opcoes: ['Tóquio', 'Quioto', 'Nagasáqui', 'Osaca'],
        respostaCorreta: 2,
        pontuacao: 50,
        estado: 'Publicado',
      },
    ]);

    const produtos = await Produto.create([
      {
        nome: 'Catálogo Oficial da Exposição',
        descricao: 'Edição ilustrada com capa dura e 180 páginas sobre o acervo permanente.',
        categoria: 'Livros',
        imagemUrl:
          'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&auto=format&fit=crop&q=80',
        preco: 18.0,
        stock: 25,
        estado: 'Publicado',
      },
      {
        nome: 'Réplica em Cerâmica da Custódia',
        descricao: 'Peça decorativa artesanal numerada inspirada na Custódia de Belém.',
        categoria: 'Réplicas',
        imagemUrl:
          'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600&auto=format&fit=crop&q=80',
        preco: 14.5,
        stock: 12,
        estado: 'Publicado',
      },
      {
        nome: 'Tote Bag Museu Vivo',
        descricao: 'Saco em algodão orgânico 100% com ilustração minimalista da fachada.',
        categoria: 'Acessórios',
        imagemUrl:
          'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=600&auto=format&fit=crop&q=80',
        preco: 12.0,
        stock: 40,
        estado: 'Publicado',
      },
      {
        nome: 'Caderno de Esboços Renascença',
        descricao: 'Caderno A5 de papel texturado (120g) para desenho e apontamentos.',
        categoria: 'Papelaria',
        imagemUrl:
          'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600&auto=format&fit=crop&q=80',
        preco: 9.5,
        stock: 30,
        estado: 'Publicado',
      },
    ]);

    const hoje = new Date();
    const diasAtras = (d: number) => new Date(hoje.getTime() - d * 86400000);

    const sessoes = await VisitorSession.create([
      {
        codigoSessao: 'VISIT-DEMO01',
        pontosVisitados: [
          { pontoId: pontos[0]._id, visitadoEm: diasAtras(4) },
          { pontoId: pontos[1]._id, visitadoEm: diasAtras(4) },
          { pontoId: pontos[2]._id, visitadoEm: diasAtras(4) },
          { pontoId: pontos[4]._id, visitadoEm: diasAtras(4) },
        ],
        desafiosRespondidos: [
          { desafioId: desafios[0]._id, respostaEscolhida: 1, correta: true, pontosGanhos: 50, respondidoEm: diasAtras(4) },
          { desafioId: desafios[1]._id, respostaEscolhida: 1, correta: true, pontosGanhos: 50, respondidoEm: diasAtras(4) },
        ],
        pontuacaoTotal: 100,
        distincoesConquistadas: [
          { percursoId: percursos[0]._id, titulo: 'Mestre das Belas-Artes', conquistadaEm: diasAtras(4) },
        ],
        criadoEm: diasAtras(4),
      },
      {
        codigoSessao: 'VISIT-DEMO02',
        pontosVisitados: [
          { pontoId: pontos[0]._id, visitadoEm: diasAtras(2) },
          { pontoId: pontos[2]._id, visitadoEm: diasAtras(2) },
        ],
        desafiosRespondidos: [
          { desafioId: desafios[2]._id, respostaEscolhida: 1, correta: true, pontosGanhos: 60, respondidoEm: diasAtras(2) },
        ],
        pontuacaoTotal: 60,
        criadoEm: diasAtras(2),
      },
      {
        codigoSessao: 'VISIT-DEMO03',
        pontosVisitados: [
          { pontoId: pontos[2]._id, visitadoEm: diasAtras(1) },
          { pontoId: pontos[3]._id, visitadoEm: diasAtras(1) },
          { pontoId: pontos[4]._id, visitadoEm: diasAtras(1) },
          { pontoId: pontos[5]._id, visitadoEm: diasAtras(1) },
        ],
        desafiosRespondidos: [
          { desafioId: desafios[2]._id, respostaEscolhida: 1, correta: true, pontosGanhos: 60, respondidoEm: diasAtras(1) },
          { desafioId: desafios[3]._id, respostaEscolhida: 2, correta: true, pontosGanhos: 50, respondidoEm: diasAtras(1) },
        ],
        pontuacaoTotal: 110,
        distincoesConquistadas: [
          { percursoId: percursos[1]._id, titulo: 'Navegador do Património', conquistadaEm: diasAtras(1) },
        ],
        criadoEm: diasAtras(1),
      },
      {
        codigoSessao: 'VISIT-DEMO04',
        pontosVisitados: [{ pontoId: pontos[0]._id, visitadoEm: hoje }],
        pontuacaoTotal: 0,
        criadoEm: hoje,
      },
    ]);

    await Satisfacao.create([
      {
        sessaoId: sessoes[0]._id,
        classificacaoGlobal: 5,
        clarezaConteudos: 5,
        comentario: 'Adorei os desafios interativos! Tornou a visita muito mais envolvente.',
        dataResposta: diasAtras(4),
      },
      {
        sessaoId: sessoes[1]._id,
        classificacaoGlobal: 4,
        clarezaConteudos: 5,
        comentario: 'Leitura de QR Code muito rápida e textos bem explicados.',
        dataResposta: diasAtras(2),
      },
      {
        sessaoId: sessoes[2]._id,
        classificacaoGlobal: 5,
        clarezaConteudos: 4,
        comentario: 'Excelente guia digital e loja prática para levantar à saída.',
        dataResposta: diasAtras(1),
      },
    ]);

    await Encomenda.create([
      {
        codigo: 'ENC-2026-001',
        sessaoId: sessoes[0]._id,
        nomeCliente: 'João Silva',
        emailCliente: 'joao.silva@exemplo.pt',
        itens: [
          { produtoId: produtos[0]._id, nome: produtos[0].nome, precoUnitario: 18.0, quantidade: 1 },
          { produtoId: produtos[1]._id, nome: produtos[1].nome, precoUnitario: 14.5, quantidade: 1 },
        ],
        total: 32.5,
        estado: 'pronta_levantamento',
        pagamentoSimulado: true,
        criadoEm: diasAtras(2),
      },
      {
        codigo: 'ENC-2026-002',
        sessaoId: sessoes[2]._id,
        nomeCliente: 'Ana Margarida',
        emailCliente: 'anam@exemplo.pt',
        itens: [{ produtoId: produtos[2]._id, nome: produtos[2].nome, precoUnitario: 12.0, quantidade: 2 }],
        total: 24.0,
        estado: 'confirmada',
        pagamentoSimulado: true,
        criadoEm: diasAtras(1),
      },
      {
        codigo: 'ENC-2026-003',
        sessaoId: sessoes[1]._id,
        nomeCliente: 'Carlos Manuel',
        emailCliente: 'carlos.m@exemplo.pt',
        itens: [{ produtoId: produtos[3]._id, nome: produtos[3].nome, precoUnitario: 9.5, quantidade: 1 }],
        total: 9.5,
        estado: 'entregue',
        pagamentoSimulado: true,
        criadoEm: diasAtras(3),
      },
    ]);

    await MensagemChat.create([
      {
        sessaoId: sessoes[0]._id,
        remetenteTipo: 'visitante',
        remetenteNome: 'Visitante (VISIT-DEMO01)',
        conteudo: 'Boa tarde! Onde posso levantar a minha encomenda da loja?',
        criadoEm: diasAtras(1),
      },
      {
        sessaoId: sessoes[0]._id,
        remetenteTipo: 'equipa',
        remetenteNome: 'Dra. Teresa Bento (Gestor)',
        conteudo: 'Olá! Pode levantar diretamente no balcão da receção principal indicando o código ENC-2026-001.',
        criadoEm: hoje,
      },
    ]);

    console.log('✅ Seed completo concluído!');
    console.log('   Contas: admin / gestor / colaborador / mrocha (pendente)');
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Erro no seed:', error);
    process.exit(1);
  }
};

seed();
