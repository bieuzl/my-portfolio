export const profile = {
  name: 'Gabriel de França Castro',
  positioning: 'Inteligência Artificial • Engenharia de Agentes • Orquestração Multiagente • Software',
  location: 'São Paulo – SP, Brasil',
  availability: 'Presencial em São Paulo, híbrido ou remoto. Preferência por híbrido e remoto.',
  objective: 'Busco oportunidades de estágio e nível júnior em IA e IA Generativa, engenharia de agentes, orquestração multiagente, automação inteligente, engenharia de software, Full Stack, Back-end e TI.',
  languages: 'Português nativo · Inglês iniciante',
  email: 'Gabrielcastro.dev01@gmail.com',
  phone: '(11) 96207-4457',
  phoneUrl: 'tel:+5511962074457',
  whatsapp: 'https://wa.me/5511962074457',
  linkedin: 'https://www.linkedin.com/in/bieuzl',
  github: 'https://github.com/bieuzl',
  portfolio: 'https://my-portfolio-seven-beryl-94.vercel.app',
} as const

export const experience = [
  {
    id: 'impacta',
    company: 'Impacta',
    role: 'Consultor de Vendas',
    period: '17/08/2026 – 09/11/2026',
    caption: '130% da meta · +50 leads/dia',
    deliveries: [
      'Atendimento ativo e receptivo de mais de 50 leads por dia via RD Station CRM e WhatsApp.',
      'Prospecção, qualificação, negociação, contorno de objeções e fechamento de matrículas.',
      'Uso de ferramentas de IA para agilizar abordagens e apoiar rotinas comerciais.',
    ],
    highlights: [
      { value: '130%', label: 'da meta no 1º mês, com entrada na metade do período' },
      { value: '100%', label: 'da meta no 2º mês' },
      { value: '89%', label: 'da meta no 3º mês' },
    ],
  },
  {
    id: 'aec',
    company: 'AeC',
    role: 'Aprendiz de Telesserviços',
    period: '15/09/2025 – 02/04/2026',
    caption: 'Operação Livelo',
    deliveries: [
      'Atendimento e suporte ao cliente na operação do produto Livelo.',
      'Diagnóstico, análise e resolução direta de solicitações ou encaminhamento estruturado a áreas especializadas.',
    ],
    highlights: [{ value: 'Livelo', label: 'Operação de atendimento e suporte' }],
  },
  {
    id: 'la-pasta',
    company: 'La Pasta Fina',
    role: 'Auxiliar de Cozinha / Operador de Máquinas',
    period: 'Fev/2025 – 29/06/2025',
    caption: '~10 pessoas treinadas',
    note: 'Registro formal de 01/04/2025 a 29/06/2025.',
    deliveries: [
      'Promoção de Auxiliar de Cozinha para Operador de Máquinas após cerca de um mês.',
      'Operação de máquinas para produzir massas sob demanda e apoio à organização operacional.',
    ],
    highlights: [{ value: '~10', label: 'novos funcionários treinados e orientados' }],
  },
] as const

export const education = [
  {
    label: 'Graduação',
    title: 'Faculdade Impacta',
    description: 'Tecnologia em Análise e Desenvolvimento de Sistemas. Primeiro semestre concluído, período noturno.',
    period: 'Ago/2026 – Jun/2029 (previsão)',
  },
  {
    label: 'Transferência',
    title: 'Universidade Cruzeiro do Sul',
    description: 'Análise e Desenvolvimento de Sistemas, parcialmente cursada. Transferência para a Faculdade Impacta.',
    period: 'Fev/2024 – Mar/2025',
  },
  {
    label: 'Prática',
    title: 'Desenvolvimento Profissional Contínuo',
    description: 'Estudo IA Generativa, Prompt e Context Engineering, arquitetura multiagente, integração de LLMs, automação inteligente, desenvolvimento assistido por IA, APIs e qualidade de software por meio de documentação técnica, experimentação e projetos práticos.',
  },
  {
    label: 'Competências',
    title: 'Competências comportamentais',
    description: 'Autodidatismo, pensamento analítico, raciocínio lógico, resolução de problemas, senso de dono, escuta ativa, trabalho em equipe, adaptabilidade, foco em resultados, treinamento de pessoas e mentalidade de produto.',
  },
] as const

export const stack = [
  {
    id: 'ai',
    title: 'IA e Agentes',
    description: 'Orquestração de agentes, integração com modelos e automação de fluxos.',
    tools: ['GenAI', 'LLMs', 'Prompt Engineering', 'Context Engineering', 'AI Agents', 'Multi-Agent Systems', 'Agent Orchestration', 'MCP (servidores existentes)', 'Skills reutilizáveis', 'Tool Calling', 'AI Workflows', 'Agent Handoff', 'Task Delegation', 'Ollama (modelos locais)', 'Otimização de tokens', 'Desenvolvimento assistido por IA'],
  },
  {
    id: 'backend',
    title: 'Engenharia e Back-end',
    description: 'Arquitetura de aplicações, integração de serviços, processos e qualidade de software.',
    tools: ['Arquitetura de aplicações', 'APIs REST/HTTP/JSON', 'WebSocket', 'Webhooks', 'Filas e concorrência entre projetos', 'Ciclo de vida de processos', 'OTP', 'QA', 'Testes automatizados', 'CI', 'Monitoramento de recursos', 'Java 17', 'Spring Boot', 'Spring Security', 'JPA/Hibernate', 'Node.js', 'Fastify', 'Deno', 'TypeScript', 'JavaScript'],
  },
  {
    id: 'frontend',
    title: 'Front-end e Mobile',
    description: 'Interfaces web, desktop e mobile, com animação e experimentos em Web 3D.',
    tools: ['React', 'Vite', 'GSAP', 'Canvas 2D', 'Electron', 'HTML', 'CSS', 'Flutter', 'Dart', 'Xcode', 'Blender (uso pontual em Web 3D)'],
  },
  {
    id: 'infra',
    title: 'Dados e Infra',
    description: 'Bancos relacionais, serviços de aplicação, deploy e versionamento.',
    tools: ['PostgreSQL', 'SQLite', 'SQL', 'Supabase (Auth, Realtime, Storage, Edge Functions)', 'Firebase', 'Xano', 'Git', 'GitHub', 'GitHub Actions', 'Vercel', 'Render', 'Docker Compose', 'pnpm'],
  },
  {
    id: 'integrations',
    title: 'Modelos e Integrações',
    description: 'Modelos e ferramentas de IA, canais, pagamentos e serviços integrados.',
    tools: ['OpenAI (GPT/ChatGPT/Codex)', 'Anthropic (Claude/Claude Code)', 'Google Gemini', 'Antigravity', 'Kimi', 'Qwen', 'DeepSeek', 'Gemma', 'OpenCode', 'WhatsApp Cloud API', 'Meta Graph API', 'Asaas', 'Resend', 'ZapSign', 'Brevo', 'Google Auth', 'RD Station CRM', 'Trello'],
  },
] as const
