export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'API Museu Vivo',
    version: '1.0.0',
    description:
      'API RESTful (padrão MVC) para gestão de conteúdos do museu, guia digital interativo, gamificação, loja, chat e dashboards.',
  },
  servers: [{ url: 'http://localhost:5001', description: 'Servidor Local' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token JWT para utilizadores do backoffice (Administrador, Gestor, Utilizador).',
      },
      visitorSession: {
        type: 'apiKey',
        in: 'header',
        name: 'x-visitor-session',
        description: 'Código da sessão do visitante obtido em POST /api/visita/iniciar.',
      },
    },
    schemas: {
      Erro: {
        type: 'object',
        properties: {
          mensagem: { type: 'string', example: 'Permissão negada ou dados inválidos.' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'admin' },
          password: { type: 'string', example: 'adminPassword123' },
        },
      },
      PontoRequest: {
        type: 'object',
        required: ['titulo', 'sala', 'categoria', 'descricao'],
        properties: {
          titulo: { type: 'string', example: 'Painéis de São Vicente de Fora' },
          autor: { type: 'string', example: 'Nuno Gonçalves (c. 1470)' },
          sala: { type: 'string', example: '65f0a1b2c3d4e5f6a7b8c9d0' },
          categoria: { type: 'string', example: 'Pintura a Óleo' },
          descricao: { type: 'string', example: 'Obra-prima da pintura portuguesa do século XV.' },
          estado: { type: 'string', enum: ['Publicado', 'Rascunho'] },
          layoutConfig: {
            type: 'object',
            properties: {
              modelo: { type: 'string', enum: ['destaque', 'lado_a_lado'] },
              ordemSeccoes: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
      EncomendaRequest: {
        type: 'object',
        required: ['nomeCliente', 'emailCliente', 'itens'],
        properties: {
          nomeCliente: { type: 'string', example: 'João Silva' },
          emailCliente: { type: 'string', example: 'joao@exemplo.pt' },
          itens: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                produtoId: { type: 'string' },
                quantidade: { type: 'integer', example: 1 },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica estado da API',
        responses: { 200: { description: 'API operacional' } },
      },
    },
    '/api/auth/registo': {
      post: {
        tags: ['Autenticação'],
        summary: 'Registo público (perfil Utilizador pendente)',
        responses: { 201: { description: 'Conta criada como pendente' }, 409: { description: 'Utilizador já existe' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Login com username e password',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
        responses: { 200: { description: 'Token JWT devolvido' }, 401: { description: 'Credenciais inválidas' }, 403: { description: 'Conta pendente ou rejeitada' } },
      },
    },
    '/api/auth/qr-login/gerar': {
      post: {
        tags: ['Autenticação'],
        security: [{ bearerAuth: [] }],
        summary: 'Gera código QR temporário a partir de sessão autenticada',
        responses: { 200: { description: 'Token e imagem QR devolvidos' } },
      },
    },
    '/api/auth/qr-login/consumir': {
      post: {
        tags: ['Autenticação'],
        summary: 'Inicia sessão usando token de código QR gerado noutro dispositivo',
        responses: { 200: { description: 'Sessão iniciada' }, 401: { description: 'Código expirado ou inválido' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticação'],
        security: [{ bearerAuth: [] }],
        summary: 'Consulta perfil autenticado',
        responses: { 200: { description: 'Dados do utilizador' }, 401: { description: 'Não autenticado' } },
      },
    },
    '/api/auth/pendentes': {
      get: {
        tags: ['Administração'],
        security: [{ bearerAuth: [] }],
        summary: 'Lista contas pendentes (Administrador)',
        responses: { 200: { description: 'Lista de pendentes' }, 403: { description: 'Acesso restrito a Administrador' } },
      },
    },
    '/api/museu': {
      get: { tags: ['Museu'], summary: 'Obtém informações públicas do museu', responses: { 200: { description: 'Dados do museu' } } },
      put: { tags: ['Museu'], security: [{ bearerAuth: [] }], summary: 'Atualiza dados do museu (Administrador)', responses: { 200: { description: 'Atualizado' } } },
    },
    '/api/salas': {
      get: { tags: ['Salas'], summary: 'Lista salas (visitantes veem apenas publicadas)', responses: { 200: { description: 'Lista paginada de salas' } } },
      post: { tags: ['Salas'], security: [{ bearerAuth: [] }], summary: 'Cria sala', responses: { 201: { description: 'Sala criada' } } },
    },
    '/api/pontos': {
      get: {
        tags: ['Pontos de Interesse'],
        summary: 'Lista pontos com paginação, pesquisa, filtros e ordenação',
        parameters: [
          { name: 'sala', in: 'query', schema: { type: 'string' } },
          { name: 'categoria', in: 'query', schema: { type: 'string' } },
          { name: 'estado', in: 'query', schema: { type: 'string', enum: ['Publicado', 'Rascunho'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Lista de pontos' } },
      },
      post: {
        tags: ['Pontos de Interesse'],
        security: [{ bearerAuth: [] }],
        summary: 'Cria ponto de interesse',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PontoRequest' } } } },
        responses: { 201: { description: 'Ponto criado' } },
      },
    },
    '/api/pontos/{identificador}': {
      get: {
        tags: ['Pontos de Interesse'],
        summary: 'Obtém ponto por ID ou código QR (bloqueia rascunhos a visitantes)',
        parameters: [{ name: 'identificador', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Detalhe do ponto' }, 403: { description: 'Conteúdo em rascunho' }, 404: { description: 'Não encontrado' } },
      },
    },
    '/api/pontos/{id}/qrcode': {
      get: {
        tags: ['Pontos de Interesse'],
        security: [{ bearerAuth: [] }],
        summary: 'Descarrega QR Code do ponto em SVG ou PNG',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'formato', in: 'query', schema: { type: 'string', enum: ['svg', 'png'] } },
        ],
        responses: { 200: { description: 'Imagem do QR Code' } },
      },
    },
    '/api/percursos': {
      get: { tags: ['Percursos'], summary: 'Lista percursos', responses: { 200: { description: 'Lista de percursos' } } },
      post: { tags: ['Percursos'], security: [{ bearerAuth: [] }], summary: 'Cria percurso', responses: { 201: { description: 'Percurso criado' } } },
    },
    '/api/desafios': {
      get: { tags: ['Desafios'], summary: 'Lista desafios', responses: { 200: { description: 'Lista de desafios' } } },
      post: { tags: ['Desafios'], security: [{ bearerAuth: [] }], summary: 'Cria desafio', responses: { 201: { description: 'Desafio criado' } } },
    },
    '/api/visita/iniciar': {
      post: { tags: ['Guia & Gamificação'], summary: 'Cria uma sessão anónima de visitante', responses: { 201: { description: 'Sessão criada' } } },
    },
    '/api/visita/resumo': {
      get: { tags: ['Guia & Gamificação'], security: [{ visitorSession: [] }], summary: 'Resumo do progresso e pontuação da sessão', responses: { 200: { description: 'Resumo da sessão' } } },
    },
    '/api/visita/pontos/{pontoId}/visitar': {
      post: {
        tags: ['Guia & Gamificação'],
        security: [{ visitorSession: [] }],
        summary: 'Marca ponto como visitado sem duplicações',
        parameters: [{ name: 'pontoId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Visita registada' }, 200: { description: 'Já visitado anteriormente' } },
      },
    },
    '/api/visita/desafios/{desafioId}/responder': {
      post: {
        tags: ['Guia & Gamificação'],
        security: [{ visitorSession: [] }],
        summary: 'Submete resposta a desafio (apenas 1.ª tentativa pontua)',
        parameters: [{ name: 'desafioId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Resposta validada' }, 409: { description: 'Desafio já respondido nesta sessão' } },
      },
    },
    '/api/satisfacao': {
      post: { tags: ['Satisfação'], security: [{ visitorSession: [] }], summary: 'Submete avaliação da visita (1 por sessão)', responses: { 201: { description: 'Registado' }, 409: { description: 'Já submetido' } } },
      get: { tags: ['Satisfação'], security: [{ bearerAuth: [] }], summary: 'Consulta respostas (Gestor/Admin)', responses: { 200: { description: 'Lista e médias' } } },
    },
    '/api/produtos': {
      get: { tags: ['Loja'], summary: 'Lista produtos da loja', responses: { 200: { description: 'Lista de produtos' } } },
      post: { tags: ['Loja'], security: [{ bearerAuth: [] }], summary: 'Cria produto', responses: { 201: { description: 'Produto criado' } } },
    },
    '/api/encomendas': {
      post: {
        tags: ['Loja'],
        security: [{ visitorSession: [] }],
        summary: 'Cria encomenda com validação de preços e stock na API',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/EncomendaRequest' } } } },
        responses: { 201: { description: 'Encomenda confirmada' }, 400: { description: 'Stock insuficiente ou quantidade inválida' } },
      },
      get: { tags: ['Loja'], security: [{ bearerAuth: [] }], summary: 'Lista encomendas (Gestor/Admin)', responses: { 200: { description: 'Lista de encomendas' } } },
    },
    '/api/encomendas/{id}/estado': {
      patch: {
        tags: ['Loja'],
        security: [{ bearerAuth: [] }],
        summary: 'Atualiza estado da encomenda (confirmada -> pronta_levantamento -> entregue)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Estado atualizado' } },
      },
    },
    '/api/chat/visitante': {
      get: { tags: ['Chat'], security: [{ visitorSession: [] }], summary: 'Histórico do chat do visitante', responses: { 200: { description: 'Mensagens' } } },
      post: { tags: ['Chat'], security: [{ visitorSession: [] }], summary: 'Envia mensagem para a equipa', responses: { 201: { description: 'Mensagem enviada' } } },
    },
    '/api/chat/conversas': {
      get: { tags: ['Chat'], security: [{ bearerAuth: [] }], summary: 'Lista conversas de visitantes (Equipa)', responses: { 200: { description: 'Conversas ativas' } } },
    },
    '/api/dashboard': {
      get: { tags: ['Dashboard'], security: [{ bearerAuth: [] }], summary: 'Indicadores e gráfico temporal (Gestor/Admin)', responses: { 200: { description: 'Métricas do museu' } } },
    },
    '/api/upload': {
      post: { tags: ['Uploads'], security: [{ bearerAuth: [] }], summary: 'Carrega imagem ou PDF', responses: { 201: { description: 'URL do ficheiro devolvido' } } },
    },
  },
};
