import type { DoorId } from './journey'

export type CardIcon = 'agent' | 'message' | 'crm' | 'server' | 'database' | 'mobile' | 'city' | 'cart'

interface PreviewImage {
  src: string
  alt: string
  width: number
  height: number
  caption: string
}

export interface CaseCard {
  id: string
  icon: CardIcon
  title: string
  subtitle: string
  description: string
  details: readonly { title: string; description: string }[]
  stack: readonly string[]
  preview: {
    device: 'browser' | 'phone'
    label: string
    steps: readonly string[]
    image?: PreviewImage
  }
}

interface Door {
  id: DoorId
  title: string
  subtitle: string
  role: string
  collaboration: string
  period: string
  description: string
  highlights: readonly string[]
  cards: readonly CaseCard[]
  links?: readonly { label: string; href: string }[]
  privateRepo?: boolean
}

export const doors: readonly Door[] = [
  {
    id: 'ayllu',
    title: 'Ayllu',
    subtitle: 'Orquestrador Multiagente de Inteligência Artificial',
    role: 'Criador e mantenedor',
    collaboration: 'Projeto individual open source',
    period: 'Dezembro de 2026–Atual',
    description: 'Aplicativo desktop que coordena agentes de direção, desenvolvimento, revisão de qualidade e identificação de bugs. Uso o Ayllu diariamente. O multiplayer em tempo real está em desenvolvimento.',
    highlights: ['Filas independentes por projeto', 'LLMs, CLIs, MCP e Ollama', 'Canvas 2D e monitoramento de execução'],
    links: [{ label: 'GitHub', href: 'https://github.com/bieuzl/ayllu' }],
    cards: [
      {
        id: 'ayllu-city', icon: 'city',
        title: 'Canvas e observabilidade',
        subtitle: 'Projetos e suas execuções em uma interface visual',
        description: 'O Canvas 2D reúne os projetos e seus agentes em um mapa. O cache reaproveita elementos renderizados, enquanto a câmera e o minimapa ajudam a navegar entre os projetos.',
        details: [
          { title: 'Acompanhamento de tarefas', description: 'Duração, status, tokens e handoffs mostram onde está o trabalho e quando ele passa de um agente para outro.' },
          { title: 'Monitoramento local', description: 'A aplicação acompanha RAM, uptime, estimativa de CPU e o processo Node.js com seus processos filhos.' },
        ],
        stack: ['Canvas 2D', 'JavaScript', 'HTML', 'CSS', 'WebSocket'],
        preview: {
          device: 'browser', label: 'Visão do projeto', steps: ['Canvas com cache', 'Câmera e minimapa', 'Acompanhamento de execução'],
          image: { src: 'ayllu-city.webp', alt: 'Interface do Ayllu com mapa de projetos e lista de agentes', width: 1180, height: 736, caption: 'Captura do Ayllu' },
        },
      },
      {
        id: 'ayllu-orchestration', icon: 'agent',
        title: 'Filas por projeto',
        subtitle: 'Execução sequencial na fila e concorrente entre projetos',
        description: 'Cada projeto tem sua própria fila. As tarefas avançam em sequência dentro dela, enquanto as filas dos demais projetos podem rodar em paralelo.',
        details: [
          { title: 'Integrações de execução', description: 'O orquestrador conecta diferentes APIs de LLMs, CLIs, servidores MCP e Ollama.' },
          { title: 'Ciclo de vida', description: 'A aplicação acompanha os processos iniciados pela orquestração e permite cancelar execuções.' },
        ],
        stack: ['Electron', 'Node.js', 'TypeScript', 'SQLite', 'MCP', 'APIs de LLMs', 'Ollama'],
        preview: { device: 'browser', label: 'Fluxo de execução', steps: ['Tarefa entra na fila do projeto', 'Agente executa pela integração escolhida', 'Status e handoffs acompanham a execução'] },
      },
      {
        id: 'ayllu-architecture', icon: 'server',
        title: 'Testes e CI',
        subtitle: 'Validação local e em ambientes de CI',
        description: 'A execução local relatada aprovou os 58 testes automatizados distribuídos em 10 arquivos, com 30,27% de cobertura de linhas.',
        details: [
          { title: 'Matriz de CI', description: 'O GitHub Actions verifica Linux, macOS, Windows e Docker. Linux, macOS e Docker passaram.' },
          { title: 'Windows', description: 'Houve uma investigação pontual da árvore de processos nesse ambiente.' },
        ],
        stack: ['GitHub Actions', 'Docker Compose'],
        preview: { device: 'browser', label: 'Validação local e CI', steps: ['58 testes aprovados localmente', '30,27% de cobertura local de linhas', 'CI em Linux, macOS, Windows e Docker'] },
      },
    ],
  },
  {
    id: 'ayni',
    title: 'Ayni CRM',
    subtitle: 'CRM Inteligente e Automação Comercial',
    role: 'Fundador, CEO e responsável pela IA',
    collaboration: 'Equipe de 2',
    period: 'Outubro de 2026–Atual',
    description: 'CRM para prospecção, auditoria técnica e gestão de estúdios, com cobranças e assinaturas. O MVP e seus agentes estão em desenvolvimento e o produto está em validação interna, sem clientes pagantes em produção.',
    highlights: ['Agentes Asta e Atlas com Gemini', 'Prospecção e auditoria técnica', 'Gestão de estúdios, cobranças e assinaturas'],
    privateRepo: true,
    cards: [
      {
        id: 'ayni-agents', icon: 'agent',
        title: 'Asta e Atlas',
        subtitle: 'Dois agentes especializados com Google Gemini',
        description: 'Sou responsável pela frente de IA do CRM. Asta e Atlas usam Google Gemini e estão em desenvolvimento para atender necessidades operacionais diferentes.',
        details: [
          { title: 'Asta', description: 'Dedica-se ao suporte e às rotinas operacionais do estúdio.' },
          { title: 'Atlas', description: 'Concentra análises, processamento e automações mais complexas.' },
        ],
        stack: ['Google Gemini', 'TypeScript'],
        preview: { device: 'browser', label: 'Especialidades dos agentes', steps: ['Asta · Suporte e rotinas operacionais', 'Atlas · Análises, processamento e automações complexas'] },
      },
      {
        id: 'ayni-commercial', icon: 'crm',
        title: 'Operação de estúdios',
        subtitle: 'Prospecção, auditoria, cobranças e assinaturas',
        description: 'O MVP reúne prospecção, auditoria técnica e gestão comercial para que o estúdio acompanhe essas atividades no CRM.',
        details: [
          { title: 'Gestão comercial', description: 'Cobranças e assinaturas fazem parte do escopo junto às ferramentas de prospecção e auditoria.' },
          { title: 'Serviços integrados', description: 'O projeto inclui Asaas para cobranças, Resend para e-mail e ZapSign para assinaturas.' },
        ],
        stack: ['Asaas', 'Resend', 'ZapSign'],
        preview: { device: 'browser', label: 'Jornada comercial', steps: ['Prospecção', 'Auditoria técnica', 'Gestão de estúdios, cobranças e assinaturas'] },
      },
      {
        id: 'ayni-architecture', icon: 'database',
        title: 'Monorepo e Supabase',
        subtitle: 'Interface animada e serviços de aplicação',
        description: 'O monorepo usa pnpm para organizar o código do CRM, da interface aos serviços de aplicação.',
        details: [
          { title: 'Interface', description: 'React e TypeScript compõem o frontend com Vite e animações GSAP. A stack de implantação inclui Vercel.' },
          { title: 'Serviços de aplicação', description: 'O Supabase reúne Auth, Storage e Realtime. O projeto usa PostgreSQL e Edge Functions em Deno.' },
        ],
        stack: ['React', 'TypeScript', 'Vite', 'GSAP', 'pnpm', 'Supabase', 'PostgreSQL', 'Deno', 'Vercel'],
        preview: { device: 'browser', label: 'Arquitetura do CRM', steps: ['Interface React com TypeScript e GSAP', 'Supabase Auth, Storage e Realtime', 'Edge Functions e PostgreSQL'] },
      },
    ],
  },
  {
    id: 'financer',
    title: 'Financer AI',
    subtitle: 'Gestão Financeira com Inteligência Artificial',
    role: 'Desenvolvedor',
    collaboration: 'Projeto colaborativo',
    period: 'Junho de 2026–Atual',
    description: 'Protótipo de portfólio com foco em backend e integrações. Usa WhatsApp e Gemini para transformar mensagens em linguagem natural em registros financeiros estruturados.',
    highlights: ['Extração e classificação com Gemini', 'Webhooks e integração com WhatsApp', 'Backend Java e Node.js com PostgreSQL'],
    links: [{ label: 'GitHub', href: 'https://github.com/EzequielMags/FinancerAI' }],
    cards: [
      {
        id: 'financer-api', icon: 'server',
        title: 'API financeira em Java',
        subtitle: 'Regras de negócio, segurança e persistência',
        description: 'A API Java recebe os registros já estruturados e aplica as regras de negócio do protótipo antes da persistência.',
        details: [
          { title: 'Regras e segurança', description: 'O backend usa Java 17 e Spring Boot para processar as operações financeiras e Spring Security para proteger o acesso às APIs.' },
          { title: 'Persistência relacional', description: 'JPA e Hibernate fazem o mapeamento para armazenar os registros no PostgreSQL.' },
        ],
        stack: ['Java 17', 'Spring Boot', 'Spring Security', 'JPA', 'Hibernate', 'PostgreSQL'],
        preview: {
          device: 'browser', label: 'Serviço de transações', steps: ['Registro estruturado recebido pela API', 'Validação e regras de negócio', 'Persistência em PostgreSQL'],
          image: { src: 'financerai-mockup.svg', alt: 'Mockup com mensagem financeira, código ilustrativo da API Java e confirmação do registro', width: 800, height: 500, caption: 'Mockup ilustrativo do fluxo' },
        },
      },
      {
        id: 'financer-whatsapp', icon: 'message',
        title: 'Da mensagem ao registro',
        subtitle: 'Extração e classificação em linguagem natural',
        description: 'O usuário descreve um gasto ou recebimento no WhatsApp. O Google Gemini interpreta, extrai e classifica as informações para que o backend receba um registro estruturado.',
        details: [
          { title: 'Exemplo ilustrativo', description: 'Uma mensagem como “Gastei R$ 50 no Uber” pode ser estruturada como despesa de transporte no valor de R$ 50.' },
          { title: 'Canal de entrada', description: 'O protótipo usa a WhatsApp Cloud API e a Meta Graph API na integração de mensagens.' },
        ],
        stack: ['Google Gemini', 'WhatsApp Cloud API', 'Meta Graph API'],
        preview: { device: 'phone', label: 'Registro pelo WhatsApp', steps: ['Mensagem em linguagem natural', 'Extração e classificação com Gemini', 'Registro financeiro estruturado'] },
      },
      {
        id: 'financer-integrations', icon: 'server',
        title: 'Serviço intermediário',
        subtitle: 'Integração entre mensageria e backends',
        description: 'Um serviço intermediário recebe os webhooks do WhatsApp e conecta os eventos de mensagem aos backends do protótipo.',
        details: [
          { title: 'Borda de integração', description: 'Node.js e Fastify compõem o backend que recebe os eventos do canal e faz a ponte com o processamento das mensagens.' },
          { title: 'Domínio financeiro', description: 'Os registros estruturados seguem para as APIs que tratam as regras de negócio, a segurança e a gravação em PostgreSQL.' },
        ],
        stack: ['Node.js', 'Fastify', 'WhatsApp Cloud API', 'Meta Graph API', 'PostgreSQL'],
        preview: { device: 'browser', label: 'Fluxo da integração', steps: ['WhatsApp Cloud API e Meta Graph API', 'Webhooks recebidos no serviço intermediário', 'Processamento nos backends e persistência'] },
      },
    ],
  },
  {
    id: 'sabor',
    title: 'Sabor Local',
    subtitle: 'Aplicativo Mobile de Delivery',
    role: 'Desenvolvedor',
    collaboration: 'Grupo FN · Equipe de 5',
    period: 'Setembro–Dezembro de 2026',
    description: 'Projeto acadêmico colaborativo de delivery. O aplicativo reúne login social, verificação por código, pedidos, pagamentos em sandbox e rastreamento.',
    highlights: ['Flutter e testes em iPhone físico', 'Login Google, OTP e redefinição de senha', 'Pedidos, rastreamento e pagamentos em sandbox'],
    links: [{ label: 'GitHub', href: 'https://github.com/bieuzl/sabor-local' }],
    cards: [
      {
        id: 'sabor-app', icon: 'mobile',
        title: 'Aplicativo em Flutter',
        subtitle: 'Builds e testes no iPhone',
        description: 'O Grupo FN desenvolveu uma jornada de delivery em Flutter e Dart, do cardápio ao acompanhamento do pedido.',
        details: [
          { title: 'Validação no dispositivo', description: 'Os builds foram gerados com Xcode e testados em um iPhone físico.' },
          { title: 'Entrega acadêmica', description: 'O trabalho foi desenvolvido por uma equipe de cinco pessoas e incluiu uma apresentação acadêmica.' },
        ],
        stack: ['Flutter', 'Dart', 'Xcode'],
        preview: {
          device: 'phone', label: 'Cardápio', steps: ['Cardápio no aplicativo', 'Seleção de produtos', 'Fluxo de pedido'],
          image: { src: 'sabor-menu.webp', alt: 'Tela do cardápio no aplicativo Sabor Local', width: 510, height: 1106, caption: 'Captura do aplicativo no iPhone' },
        },
      },
      {
        id: 'sabor-auth', icon: 'server',
        title: 'Acesso e recuperação',
        subtitle: 'Login social, OTP e redefinição de senha',
        description: 'O fluxo de acesso inclui login social, verificação por código e redefinição de senha. O aplicativo se comunica com o backend por APIs REST.',
        details: [
          { title: 'Entrada com Google', description: 'Firebase integra o login social do Google ao aplicativo Flutter.' },
          { title: 'Verificação e recuperação', description: 'O backend integra Xano e Brevo para apoiar a verificação por OTP e a recuperação de acesso.' },
        ],
        stack: ['Firebase', 'Xano', 'Brevo', 'APIs REST'],
        preview: { device: 'browser', label: 'Fluxos de autenticação', steps: ['Login social com Google e Firebase', 'Verificação por código OTP', 'Redefinição de senha'] },
      },
      {
        id: 'sabor-delivery', icon: 'cart',
        title: 'Pedidos e rastreamento',
        subtitle: 'Checkout com pagamentos em sandbox',
        description: 'A jornada conecta a criação do pedido, a etapa de pagamento e o rastreamento no aplicativo.',
        details: [
          { title: 'Pagamento de teste', description: 'O checkout integra Asaas em sandbox, onde é possível testar o fluxo sem movimentar dinheiro real.' },
          { title: 'Depois do checkout', description: 'O acompanhamento do pedido continua no app pelo fluxo de rastreamento.' },
        ],
        stack: ['Flutter', 'Xano', 'Asaas', 'APIs REST'],
        preview: {
          device: 'phone', label: 'Checkout do aplicativo', steps: ['Pedido', 'Pagamento em sandbox', 'Rastreamento'],
          image: { src: 'sabor-checkout.webp', alt: 'Tela de checkout do Sabor Local com opção de entrega e seção de pagamento', width: 510, height: 1106, caption: 'Captura do aplicativo no iPhone' },
        },
      },
    ],
  },
]

