import type { DoorId } from './journey'

export interface VisualPoint {
  label: string
  detail: string
}

export type ChapterVisual =
  | { kind: 'facts' | 'flow' | 'agents'; points: readonly VisualPoint[] }
  | { kind: 'queues' | 'captures' }

export interface Chapter {
  id: 'context' | 'architecture' | 'deliveries' | 'stage'
  label: string
  title: string
  lead: string
  items: readonly string[]
  visual: ChapterVisual
  source?: { label: string; href: string }
}

interface Capture {
  src: string
  alt: string
  width: number
  height: number
  caption: string
}

export interface Door {
  id: DoorId
  index: string
  title: string
  subtitle: string
  summary: string
  role: string
  period: string
  team: string
  stage: string
  mainStack: readonly string[]
  highlights: readonly string[]
  link?: { label: string; href: string }
  captures?: readonly Capture[]
  chapters: readonly Chapter[]
}

const ayllu = 'https://github.com/bieuzl/ayllu'
const financer = 'https://github.com/EzequielMags/FinancerAI'
const sabor = 'https://github.com/bieuzl/sabor-local'
const prune = 'https://github.com/bieuzl/prune'
// Os detalhes de implementação apontam para as revisões públicas consultadas.
const aylluFiles = ayllu + '/blob/331c0957de84162a3f5913532ad1d01f63590f26/'
const financerFiles = financer + '/blob/03e8d19c0f69a8c244433591c711647d16cf92f3/'
const saborFiles = sabor + '/blob/f3a833be6e19d538800d24761f374dc8c4e7fdb9/'
const pruneFiles = prune + '/blob/236ba07f8f657676f6997d15e5d923d960921b4c/'

export const originalDoors: readonly Door[] = [
  {
    id: 'ayllu', index: '01', title: 'Ayllu',
    subtitle: 'Orquestrador multiagente de inteligência artificial',
    summary: 'Aplicativo para coordenar agentes especializados em direção, desenvolvimento, revisão de qualidade e identificação de erros, com execução isolada por projeto.',
    role: 'Criador e mantenedor', period: 'Dez/2026 – Atual', team: 'Projeto individual de código aberto', stage: 'Uso diário no próprio fluxo',
    mainStack: ['Electron', 'Node.js', 'TypeScript', 'Canvas 2D', 'MCP'],
    highlights: ['Filas independentes por projeto', 'LLMs, CLIs locais, MCP e Ollama', 'Canvas 2D e monitoramento de execução'],
    link: { label: 'GitHub', href: ayllu },
    captures: [{ src: 'ayllu-city.webp', alt: 'Mapa de projetos do Ayllu em Canvas 2D com a lista de agentes', width: 1180, height: 736, caption: 'Cidade 2.5D e agentes na interface do Ayllu' }],
    chapters: [
      {
        id: 'context', label: 'O problema', title: 'Coordenar agentes sem perder o contexto de cada projeto',
        lead: 'Quando tarefas de desenvolvimento e revisão estão espalhadas entre ferramentas, fica difícil acompanhar quem está trabalhando e em que etapa. O Ayllu reúne essa operação numa cidade 2.5D.',
        items: ['public/ reúne câmera, minimapa e cache da cidade em Canvas 2D. electron/ empacota a interface e o servidor local para computador.'],
        visual: { kind: 'captures' },
        source: { label: 'public/map-cache.js', href: aylluFiles + 'public/map-cache.js' },
      },
      {
        id: 'architecture', label: 'Arquitetura na prática', title: 'Uma fila por projeto, vários projetos em paralelo',
        lead: 'Cada projeto consome suas tarefas na ordem de chegada. Enquanto ele aguarda a execução de um agente, outra fila pode avançar independentemente.',
        items: ['project-queue.ts guarda o estado de execução por projeto e espera uma tarefa terminar antes de consumir a próxima.', 'Ao cancelar, a fila pendente é esvaziada e a execução atual recebe um sinal de interrupção.', 'O servidor distribui eventos ao mapa por WebSocket. A camada src/db/ mantém os dados em SQLite.'],
        visual: { kind: 'queues' },
        source: { label: 'src/services/project-queue.ts', href: aylluFiles + 'src/services/project-queue.ts' },
      },
      {
        id: 'deliveries', label: 'Decisões técnicas', title: 'Provedores intercambiáveis e execução observável',
        lead: 'APIs de modelos, CLIs locais, Ollama e servidores MCP podem participar da mesma operação. A visualização acompanha o estado da tarefa e as transferências entre agentes.',
        items: ['O módulo de recursos acompanha RAM, tempo em execução e estimativa de CPU. O rastreador de processos permite associar processos filhos às execuções.'],
        visual: { kind: 'facts', points: [
          { label: 'LLMs e Ollama', detail: 'APIs de provedores e modelos locais' },
          { label: 'CLIs e MCP', detail: 'Execução local e ferramentas integradas' },
          { label: 'Telemetria', detail: 'Duração, estado, tokens, RAM e CPU' },
        ] },
        source: { label: 'src/services/system-resources.ts', href: aylluFiles + 'src/services/system-resources.ts' },
      },
      {
        id: 'stage', label: 'Resultados e status', title: 'Uso diário e verificação em quatro ambientes',
        lead: 'A integração contínua tem uma matriz para Linux, macOS e Windows, além de uma validação Docker que verifica a inicialização e a persistência após reiniciar o contêiner.',
        items: ['Na execução local relatada, 58 testes em 10 arquivos passaram. A cobertura de linhas registrada foi de 30,27%.', 'Linux, macOS e Docker passaram na rodada relatada. A árvore de processos no Windows segue em investigação pontual.', 'Colaboração em tempo real em desenvolvimento.'],
        visual: { kind: 'facts', points: [
          { label: '58 testes', detail: 'Execução local relatada em 10 arquivos' },
          { label: '30,27%', detail: 'Cobertura de linhas registrada' },
          { label: '4 ambientes', detail: 'Linux, macOS, Windows e Docker' },
        ] },
        source: { label: '.github/workflows/ci.yml', href: aylluFiles + '.github/workflows/ci.yml' },
      },
    ],
  },
  {
    id: 'ayni', index: '02', title: 'Ayni CRM',
    subtitle: 'CRM inteligente e automação comercial',
    summary: 'CRM que centraliza prospecção, auditoria técnica, gestão de estúdios, cobranças e assinaturas, com Asta e Atlas em desenvolvimento sobre o Google Gemini.',
    role: 'Fundador, CEO e responsável por IA', period: 'Out/2026 – Atual', team: 'Equipe de 2', stage: 'MVP em validação interna',
    mainStack: ['React', 'TypeScript', 'Supabase', 'Google Gemini', 'Deno'],
    highlights: ['Agentes Asta e Atlas com Gemini', 'Prospecção e auditoria técnica', 'Gestão de estúdios, cobranças e assinaturas'],
    chapters: [
      {
        id: 'context', label: 'O problema', title: 'Da prospecção à assinatura no mesmo CRM',
        lead: 'A operação comercial atravessa etapas diferentes. O Ayni CRM reúne o trabalho de prospecção e auditoria, a gestão de estúdios e os processos de cobrança e assinatura.',
        items: ['Sou responsável pela frente de IA e atuo como fundador em uma equipe de duas pessoas.'],
        visual: { kind: 'facts', points: [
          { label: 'Prospecção', detail: 'Fluxos comerciais e auditoria técnica' },
          { label: 'Gestão de estúdios', detail: 'Organização da operação' },
          { label: 'Cobranças e assinaturas', detail: 'Pagamentos e formalização de documentos' },
        ] },
      },
      {
        id: 'architecture', label: 'Arquitetura na prática', title: 'Asta e Atlas, com responsabilidades distintas',
        lead: 'O Google Gemini é a base dos dois agentes em desenvolvimento. Asta atende suporte e rotinas operacionais. Atlas é voltado a análises, processamento e automações mais complexas.',
        items: ['O monorepo organizado com pnpm reúne a interface em React e TypeScript, servida pelo Vite, e as interações em GSAP. A implantação da interface usa Vercel.'],
        visual: { kind: 'agents', points: [
          { label: 'Asta', detail: 'Suporte e rotinas operacionais' },
          { label: 'Atlas', detail: 'Análises, processamento e automações complexas' },
        ] },
      },
      {
        id: 'deliveries', label: 'Decisões técnicas', title: 'Supabase no núcleo, serviços especializados nas integrações',
        lead: 'Supabase concentra autenticação, armazenamento e atualizações em tempo real sobre PostgreSQL. As Edge Functions usam Deno.',
        items: ['Auth gerencia o acesso, Storage guarda arquivos, Realtime distribui atualizações e as funções em Deno executam rotinas no servidor.', 'Asaas cobre cobranças e assinaturas financeiras. Resend envia e-mails e ZapSign cobre assinaturas de documentos.'],
        visual: { kind: 'facts', points: [
          { label: 'Supabase', detail: 'Auth · Storage · Realtime · Edge Functions' },
          { label: 'Asaas', detail: 'Cobranças e assinaturas' },
          { label: 'Resend', detail: 'E-mails' },
          { label: 'ZapSign', detail: 'Assinaturas de documentos' },
        ] },
      },
      {
        id: 'stage', label: 'Resultados e status', title: 'MVP em validação interna',
        lead: 'Os fluxos comerciais estão em desenvolvimento e validação interna. Asta e Atlas continuam em desenvolvimento.',
        items: ['O repositório é privado e pode ser apresentado em demonstração técnica. Sem clientes pagantes em produção.'],
        visual: { kind: 'facts', points: [
          { label: 'MVP', detail: 'Validação interna' },
          { label: 'Asta e Atlas', detail: 'Agentes em desenvolvimento' },
          { label: 'Repositório privado', detail: 'Demonstração técnica' },
        ] },
      },
    ],
  },
  {
    id: 'financer', index: '03', title: 'Financer AI',
    subtitle: 'Gestão financeira com inteligência artificial',
    summary: 'Protótipo que transforma mensagens de WhatsApp em registros de receitas e despesas, da interpretação em linguagem natural à persistência no PostgreSQL.',
    role: 'Desenvolvedor · APIs Java e segurança', period: 'Jun/2026 – Atual', team: 'Projeto colaborativo', stage: 'Protótipo de portfólio',
    mainStack: ['Java 17', 'Spring Boot', 'Node.js', 'Google Gemini', 'PostgreSQL'],
    highlights: ['Extração e classificação com Gemini', 'Webhooks e integração com WhatsApp', 'Serviços Java e Node.js com PostgreSQL'],
    link: { label: 'GitHub', href: financer },
    chapters: [
      {
        id: 'context', label: 'O problema', title: 'Registrar uma despesa com a mesma facilidade de mandar mensagem',
        lead: 'Receitas e despesas podem ser descritas em português no WhatsApp. A proposta é retirar o preenchimento manual do caminho entre a conversa e o controle financeiro.',
        items: ['Quando a entrada não é reconhecida como transação, o serviço responde ao usuário em vez de persistir uma movimentação.'],
        visual: { kind: 'facts', points: [
          { label: 'Entrada', detail: 'Mensagem de texto pelo WhatsApp' },
          { label: 'Classificação', detail: 'Tipo, valor, categoria e descrição' },
          { label: 'Resposta', detail: 'Confirmação ou mensagem de entrada não reconhecida' },
        ] },
        source: { label: 'Fluxo financeiro', href: financerFiles + 'docs/fluxo-financeiro.md' },
      },
      {
        id: 'architecture', label: 'Arquitetura na prática', title: 'Da mensagem à transação confirmada',
        lead: 'O Fastify recebe o evento do WhatsApp. O serviço Node.js interpreta a mensagem com Gemini, envia a transação à API Java e confirma a operação pelo WhatsApp após a gravação.',
        items: ['No serviço Node.js, src/routes recebe os eventos, src/services coordena a interpretação e src/integrations conecta os serviços externos. A confirmação volta pela API da Meta.'],
        visual: { kind: 'flow', points: [
          { label: 'WhatsApp', detail: 'A WhatsApp Cloud API entrega a mensagem ao serviço intermediário.' },
          { label: 'Node.js e Fastify', detail: 'O webhook encaminha o texto ao serviço de interpretação.' },
          { label: 'Google Gemini', detail: 'O modelo identifica o tipo, o valor, a categoria e a descrição da transação.' },
          { label: 'Java 17 e Spring Boot', detail: 'TransactionController recebe o DTO e encaminha ao TransactionService.' },
          { label: 'PostgreSQL', detail: 'TransactionRepository grava a entidade Transaction via Spring Data JPA.' },
        ] },
        source: { label: 'backend-node/src/services/whatsapp.service.js', href: financerFiles + 'backend-node/src/services/whatsapp.service.js' },
      },
      {
        id: 'deliveries', label: 'Decisões técnicas', title: 'Regras financeiras separadas da interface HTTP',
        lead: 'O módulo Java separa controladores, serviços, entidades, DTOs e repositórios. Spring Security fica na camada de configuração e Spring Data JPA faz o mapeamento para o PostgreSQL.',
        items: ['As pastas backend-node e backend-java refletem as duas responsabilidades. O serviço Java agrupa movimentações por tipo e calcula saldo.'],
        visual: { kind: 'facts', points: [
          { label: 'TransactionController', detail: 'Entrada HTTP e retorno das transações' },
          { label: 'TransactionService', detail: 'Persistência e cálculo do resumo' },
          { label: 'TransactionRepository', detail: 'Consulta e gravação via JPA' },
        ] },
        source: { label: 'backend-java/ARQUITETURA.md', href: financerFiles + 'backend-java/ARQUITETURA.md' },
      },
      {
        id: 'stage', label: 'Resultados e status', title: 'Protótipo com fluxo de confirmação e resumo financeiro',
        lead: 'O repositório documenta um projeto acadêmico colaborativo em desenvolvimento. A API contém a rota de resumo financeiro e o serviço Node.js já possui o fluxo de confirmação por mensagem.',
        items: ['O README atribui a Gabriel as APIs principais, a autenticação, as regras de negócio e a persistência no módulo Java.'],
        visual: { kind: 'facts', points: [
          { label: 'GET /dashboard/summary', detail: 'Total de receitas, despesas e saldo' },
          { label: 'Projeto acadêmico', detail: 'Protótipo colaborativo em desenvolvimento' },
        ] },
        source: { label: 'DashboardController.java', href: financerFiles + 'backend-java/src/main/java/com/financer/IA/controller/DashboardController.java' },
      },
    ],
  },
  {
    id: 'sabor', index: '04', title: 'Sabor Local',
    subtitle: 'Aplicativo de entrega de comida',
    summary: 'Aplicativo acadêmico em Flutter, com acesso por conta Google, verificação por e-mail, pagamentos em ambiente de testes e acompanhamento do pedido.',
    role: 'Desenvolvedor', period: 'Set/2026 – Dez/2026', team: 'Grupo FN · 5 integrantes', stage: 'Projeto acadêmico',
    mainStack: ['Flutter', 'Dart', 'Firebase', 'Xano', 'Asaas'],
    highlights: ['Flutter e compilação em iPhone físico', 'Acesso com o Google, OTP e redefinição de senha', 'Pedidos, rastreamento e pagamentos em ambiente de testes'],
    link: { label: 'GitHub', href: sabor },
    captures: [
      { src: 'sabor-menu.webp', alt: 'Tela do cardápio no Sabor Local', width: 510, height: 1106, caption: 'Cardápio' },
      { src: 'sabor-checkout.webp', alt: 'Tela de finalização do pedido no Sabor Local', width: 510, height: 1106, caption: 'Finalização' },
    ],
    chapters: [
      {
        id: 'context', label: 'O problema', title: 'Uma jornada de pedido inteira no celular',
        lead: 'O Grupo FN criou um aplicativo que reúne descoberta de produtos, montagem do carrinho, pagamento e acompanhamento do pedido.',
        items: ['A interface foi construída em Flutter e Dart. As capturas mostram o aplicativo executado em iPhone físico.'],
        visual: { kind: 'captures' },
        source: { label: 'README do aplicativo', href: saborFiles + 'README.md' },
      },
      {
        id: 'architecture', label: 'Arquitetura na prática', title: 'Flutter no aparelho, serviços de pedido em Xano',
        lead: 'O acesso por conta Google usa Firebase Auth. O aplicativo chama os serviços de Xano por REST, onde ficam os fluxos de pedidos, e-mail e pagamentos.',
        items: ['Em lib/, auth/ cobre o acesso e backend/api_requests/ reúne chamadas aos serviços. Cardápio, carrinho, pagamento e pedidos têm módulos próprios.', 'A integração com Asaas cobre Pix e cartões no ambiente de testes. O Brevo envia os e-mails de verificação.'],
        visual: { kind: 'flow', points: [
          { label: 'Flutter e Dart', detail: 'Interface de cardápio, carrinho, pedido e mapa.' },
          { label: 'Google e Firebase Auth', detail: 'Acesso com a conta Google pelo Firebase.' },
          { label: 'Xano e Brevo', detail: 'Xano valida o código OTP antes de criar a conta. Brevo entrega o código por e-mail.' },
          { label: 'Asaas', detail: 'Xano integra Pix e cartões pelo Asaas no ambiente de testes.' },
        ] },
        source: { label: 'lib/backend/api_requests/api_calls.dart', href: saborFiles + 'lib/backend/api_requests/api_calls.dart' },
      },
      {
        id: 'deliveries', label: 'Decisões técnicas', title: 'Confirmar o e-mail antes de criar a conta',
        lead: 'Cadastrar antes de validar o e-mail podia deixar contas incompletas. DadosCadastroPendente mantém o formulário em memória até concluir a verificação.',
        items: ['Como o envio ficava no Xano atrás do mesmo contrato REST, a troca do provedor de e-mail para Brevo não exigiu reinstalar o aplicativo.'],
        visual: { kind: 'facts', points: [
          { label: 'DadosCadastroPendente', detail: 'Dados de cadastro em memória' },
          { label: 'OTP por e-mail', detail: 'Verificação antes de persistir a conta' },
          { label: 'Brevo', detail: 'Envio centralizado no Xano' },
        ] },
        source: { label: 'dados_cadastro_pendente.dart', href: saborFiles + 'lib/cadastro_pessoal_page/dados_cadastro_pendente.dart' },
      },
      {
        id: 'stage', label: 'Resultados e status', title: 'Validação em iPhone e apresentação acadêmica',
        lead: 'O projeto foi compilado via Xcode e validado em iPhone físico. A entrega inclui acompanhamento do pedido com mapa e uma linha do tempo por etapa.',
        items: ['O README registra a compilação nativa e a análise estática sem erros na execução relatada.'],
        visual: { kind: 'facts', points: [
          { label: 'Xcode', detail: 'Compilação em iPhone físico' },
          { label: 'Rastreamento', detail: 'Confirmado, preparo, em rota e chegando' },
          { label: 'Grupo FN', detail: 'Apresentação acadêmica' },
        ] },
        source: { label: 'mapa_rastreio_pedido.dart', href: saborFiles + 'lib/custom_code/widgets/mapa_rastreio_pedido.dart' },
      },
    ],
  },
]

export const pruneDoor: Door = {
  id: 'prune', index: '05', title: 'Prune',
  subtitle: 'Otimização de contexto para agentes de IA',
  summary: 'Kit de código aberto que reduz o volume de contexto enviado a agentes de programação. Combina instruções de uso com ferramentas que compactam saídas de terminal e respostas de ferramentas.',
  role: 'Criador e mantenedor', period: 'Dez/2026 – Atual', team: 'Projeto de código aberto', stage: 'Disponível no GitHub',
  mainStack: ['Python 3.10+', 'Shell', 'HTTP', 'GitHub Actions'],
  highlights: ['Compactação de saídas de terminal', 'CLI, hooks e auditoria de contexto', 'Proxy compatível com o cache de prompts'],
  link: { label: 'GitHub', href: prune },
  chapters: [
    {
      id: 'context', label: 'O problema', title: 'Como reduzir o contexto que o agente precisa reler?',
      lead: 'Quando um agente roda testes ou compila um projeto, a saída do terminal entra na conversa e pode ser reenviada nas chamadas seguintes. Logs extensos e leituras repetidas aumentam esse volume.',
      items: ['A skill propõe limites para consultas ao terminal e orienta o agente a pedir apenas os trechos necessários.'],
      visual: { kind: 'facts', points: [
        { label: 'Turnos', detail: 'Cada chamada pode reenviar parte do histórico' },
        { label: 'Logs', detail: 'Testes, builds e linters geram saídas extensas' },
        { label: 'Skill', detail: 'Regras reutilizáveis para limitar leituras repetidas' },
      ] },
      source: { label: 'SKILL.md', href: pruneFiles + 'SKILL.md' },
    },
    {
      id: 'architecture', label: 'Arquitetura na prática', title: 'Um motor de compactação para a CLI e os hooks',
      lead: 'A CLI executa comandos e os hooks aplicam a compactação automaticamente em agentes compatíveis. O motor usa a biblioteca padrão do Python.',
      items: ['A compactação preserva diagnósticos, totais e códigos de saída. A CLI também permite consultar a saída original capturada em caso de falha.'],
      visual: { kind: 'flow', points: [
        { label: 'Comando', detail: 'Executado pela CLI ou interceptado pelo hook' },
        { label: 'Motor', detail: 'Aplica regras conforme o tipo de saída' },
        { label: 'Agente', detail: 'Recebe uma saída compactada com os diagnósticos' },
      ] },
      source: { label: 'docs/engine.md', href: pruneFiles + 'docs/engine.md' },
    },
    {
      id: 'deliveries', label: 'Decisões técnicas', title: 'Compactar a resposta mais recente e preservar o histórico',
      lead: 'O proxy HTTP atua na resposta de ferramenta mais recente e mantém o prefixo da conversa usado pelo cache de prompts.',
      items: ['O proxy atende clientes das APIs da Anthropic e da OpenAI. A CLI também audita o volume de arquivos de instruções como AGENTS.md.'],
      visual: { kind: 'facts', points: [
        { label: 'Proxy local', detail: 'Intermedia as requisições de API' },
        { label: 'Cache de prompts', detail: 'Mantém o conteúdo dos turnos anteriores' },
        { label: 'Auditoria', detail: 'Mostra o peso das seções e arquivos de instruções' },
      ] },
      source: { label: 'docs/proxy.md', href: pruneFiles + 'docs/proxy.md' },
    },
    {
      id: 'stage', label: 'Resultados e status', title: 'Medições públicas de tokens e execução',
      lead: 'O repositório publica benchmarks que comparam execuções com e sem o Prune. Os registros incluem consumo de tokens, duração e verificações das entregas.',
      items: ['O verificador do repositório permite conferir os registros localmente. O README reúne os cenários, os resultados e as limitações.'],
      visual: { kind: 'facts', points: [
        { label: 'Tokens', detail: 'Consumo por cenário e configuração' },
        { label: 'Duração', detail: 'Tempo registrado por execução' },
        { label: 'Verificação', detail: 'Checagens das entregas e registros públicos' },
      ] },
      source: { label: 'README do Prune', href: pruneFiles + 'README.md' },
    },
  ],
}

export const doors: readonly Door[] = [...originalDoors, pruneDoor]
export const projectCount = String(doors.length).padStart(2, '0')
