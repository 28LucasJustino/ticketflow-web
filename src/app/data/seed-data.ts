import { SupportAgent, Ticket, TicketCategory, TicketPriority } from '../models/ticket.model';

export const SLA_HOURS_BY_PRIORITY: Record<TicketPriority, number> = {
  CRITICAL: 2,
  HIGH: 4,
  MEDIUM: 12,
  LOW: 24,
};

export const HOLD_REASON_PRESETS: string[] = [
  'Aguardando retorno do solicitante',
  'Aguardando peça ou fornecedor',
  'Janela de manutenção agendada',
  'Aguardando aprovação da gestão',
];

export const QUICK_REPLY_TEMPLATES: { label: string; text: string }[] = [
  {
    label: 'Pedir evidência / print',
    text: 'Olá! Poderia nos enviar uma captura de tela da mensagem de erro e confirmar se o problema ocorre em outra rede ou navegador?',
  },
  {
    label: 'Solicitar reinício e teste',
    text: 'Aplicamos um ajuste no perfil e liberamos a sessão pelo servidor. Por favor, reinicie o equipamento e nos confirme se voltou a funcionar normalmente.',
  },
  {
    label: 'Confirmar janela de espera',
    text: 'Deixei o chamado em espera enquanto aguardamos o seu retorno com o teste. Assim que responder aqui, retomamos imediatamente.',
  },
  {
    label: 'Encerrar atendimento',
    text: 'Validação concluída com sucesso! Caso o incidente volte a ocorrer ou surja qualquer outra dúvida técnica, você pode reabrir este chamado.',
  },
];

export const INITIAL_CATEGORIES: TicketCategory[] = [
  { id: 'cat-net', name: 'Infraestrutura & Redes', defaultSlaHours: 4 },
  { id: 'cat-hw', name: 'Hardware & Estações', defaultSlaHours: 12 },
  { id: 'cat-sec', name: 'Acessos & Segurança', defaultSlaHours: 2 },
  { id: 'cat-sys', name: 'Sistemas & ERP', defaultSlaHours: 8 },
  { id: 'cat-prn', name: 'Impressoras & Periféricos', defaultSlaHours: 24 },
];

export const INITIAL_AGENTS: SupportAgent[] = [
  {
    id: 'agent-marina',
    name: 'Marina Costa',
    email: 'marina.costa@ticketflow.ti',
    specialty: 'Redes, VPN & Firewall',
    initials: 'MC',
    availability: 'AVAILABLE',
    shift: '08:00 – 17:00',
    resolvedToday: 6,
  },
  {
    id: 'agent-rafael',
    name: 'Rafael Mendes',
    email: 'rafael.mendes@ticketflow.ti',
    specialty: 'Hardware & Estações de Trabalho',
    initials: 'RM',
    availability: 'BUSY',
    shift: '09:00 – 18:00',
    resolvedToday: 4,
  },
  {
    id: 'agent-beatriz',
    name: 'Beatriz Nogueira',
    email: 'beatriz.nogueira@ticketflow.ti',
    specialty: 'Acessos, AD & Sistemas ERP',
    initials: 'BN',
    availability: 'AVAILABLE',
    shift: '08:00 – 17:00',
    resolvedToday: 8,
  },
  {
    id: 'agent-lucas',
    name: 'Lucas Ferreira',
    email: 'lucas.ferreira@ticketflow.ti',
    specialty: 'Infraestrutura, Cloud & E-mail',
    initials: 'LF',
    availability: 'AWAY',
    shift: '10:00 – 19:00',
    resolvedToday: 3,
  },
];

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export function createInitialTickets(): Ticket[] {
  return [
    {
      id: 'tkt-1001',
      code: 'OS-2026-0001',
      title: 'VPN corporativa desconectando ao acessar servidor financeiro',
      description:
        'Desde hoje às 08h30 a VPN conecta normalmente, mas derruba a sessão após cerca de 2 minutos sempre que tento abrir a pasta compartilhada do fechamento mensal no servidor SRV-FIN-02.',
      requesterName: 'Camila Andrade',
      requesterDepartment: 'Financeiro',
      requesterEmail: 'camila.andrade@empresa.com.br',
      assetTag: 'NB-FIN-042',
      categoryId: 'cat-net',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assignedAgentId: 'agent-marina',
      slaDeadline: hoursFromNow(2.5),
      createdAt: minutesAgo(95),
      updatedAt: minutesAgo(14),
      messages: [
        {
          id: 'msg-1',
          authorName: 'Camila Andrade',
          authorRole: 'REQUESTER',
          content:
            'Bom dia! Estou em home office fechando a folha de pagamentos e a VPN cai toda vez que acesso o mapeamento Z:\\. Já reiniciei o roteador de casa mas continuou igual.',
          isInternalNote: false,
          createdAt: minutesAgo(95),
        },
        {
          id: 'msg-2',
          authorName: 'Sistema',
          authorRole: 'SYSTEM',
          content: 'Chamado atribuído para Marina Costa e movido para Em atendimento.',
          isInternalNote: false,
          createdAt: minutesAgo(78),
        },
        {
          id: 'msg-3',
          authorName: 'Marina Costa',
          authorRole: 'AGENT',
          authorId: 'agent-marina',
          content:
            'Verifiquei nos logs do concentrador VPN que o túnel está sofrendo timeout de MTU na rota secundária. Vou ajustar o perfil de túnel dividido antes de pedir um novo teste.',
          isInternalNote: true,
          createdAt: minutesAgo(52),
        },
        {
          id: 'msg-4',
          authorName: 'Marina Costa',
          authorRole: 'AGENT',
          authorId: 'agent-marina',
          content:
            'Oi Camila! Identifiquei quedas de pacote na sua sessão VPN e acabei de atualizar a rota do seu perfil. Você consegue desconectar o FortiClient, reconectar e tentar abrir a pasta Z:\\ novamente?',
          isInternalNote: false,
          createdAt: minutesAgo(14),
        },
      ],
    },
    {
      id: 'tkt-1002',
      code: 'OS-2026-0002',
      title: 'Notebook com superaquecimento e desligamento súbito em chamadas',
      description:
        'Durante reuniões de vídeo com compartilhamento de tela, a ventoinha fica muito alta e o equipamento desliga sozinho após ~15 minutos. Preciso do notebook para apresentar a revisão trimestral amanhã.',
      requesterName: 'Henrique Bastos',
      requesterDepartment: 'Comercial',
      requesterEmail: 'henrique.bastos@empresa.com.br',
      assetTag: 'NB-COM-118',
      categoryId: 'cat-hw',
      priority: 'MEDIUM',
      status: 'ON_HOLD',
      holdReason: 'Aguardando peça ou fornecedor — pasta térmica e cooler substituto em trânsito (previsão 14h)',
      holdSince: minutesAgo(45),
      assignedAgentId: 'agent-rafael',
      slaDeadline: hoursFromNow(7.2),
      createdAt: minutesAgo(260),
      updatedAt: minutesAgo(45),
      messages: [
        {
          id: 'msg-5',
          authorName: 'Henrique Bastos',
          authorRole: 'REQUESTER',
          content:
            'O notebook desligou no meio da apresentação com o cliente. A parte de baixo está bem quente.',
          isInternalNote: false,
          createdAt: minutesAgo(260),
        },
        {
          id: 'msg-6',
          authorName: 'Rafael Mendes',
          authorRole: 'AGENT',
          authorId: 'agent-rafael',
          content:
            'Henrique, recolhi o diagnóstico térmico aqui na bancada: o cooler está com folga no eixo e batendo 96 °C sob carga. Já deixei um notebook reserva configurado com seu acesso e solicitei o conjunto de ventilação ao almoxarifado.',
          isInternalNote: false,
          createdAt: minutesAgo(50),
        },
        {
          id: 'msg-7',
          authorName: 'Sistema',
          authorRole: 'SYSTEM',
          content:
            'Rafael Mendes colocou o chamado em espera — Motivo: Aguardando peça ou fornecedor — pasta térmica e cooler substituto em trânsito (previsão 14h).',
          isInternalNote: false,
          createdAt: minutesAgo(45),
        },
      ],
    },
    {
      id: 'tkt-1003',
      code: 'OS-2026-0003',
      title: 'Bloqueio de autenticação MFA no módulo de emissão de notas (ERP)',
      description:
        'Troquei de celular ontem e o aplicativo autenticador não gera mais o código para acessar o módulo fiscal do ERP. A equipe precisa emitir 18 notas antes das 16h.',
      requesterName: 'Patrícia Lemos',
      requesterDepartment: 'Fiscal & Faturamento',
      requesterEmail: 'patricia.lemos@empresa.com.br',
      assetTag: 'DT-FIS-009',
      categoryId: 'cat-sec',
      priority: 'CRITICAL',
      status: 'OPEN',
      assignedAgentId: null,
      slaDeadline: hoursFromNow(1.2),
      createdAt: minutesAgo(28),
      updatedAt: minutesAgo(28),
      messages: [
        {
          id: 'msg-8',
          authorName: 'Patrícia Lemos',
          authorRole: 'REQUESTER',
          content:
            'Precisamos resetar meu segundo fator de autenticação com urgência para liberar o faturamento de hoje. Meu ramal é 4412.',
          isInternalNote: false,
          createdAt: minutesAgo(28),
        },
      ],
    },
    {
      id: 'tkt-1004',
      code: 'OS-2026-0004',
      title: 'Erro de permissão ao exportar relatórios consolidados no Power BI',
      description:
        'Ao tentar exportar os indicadores semanais para XLSX aparece a mensagem "Acesso negado à política de DLP da organização". Semana passada funcionava normalmente.',
      requesterName: 'Diego Carvalho',
      requesterDepartment: 'Operações',
      requesterEmail: 'diego.carvalho@empresa.com.br',
      assetTag: 'NB-OPS-077',
      categoryId: 'cat-sys',
      priority: 'MEDIUM',
      status: 'ON_HOLD',
      holdReason: 'Aguardando aprovação da gestão para inclusão no grupo DLP-Export-Ops',
      holdSince: minutesAgo(110),
      assignedAgentId: 'agent-beatriz',
      slaDeadline: hoursFromNow(5.5),
      createdAt: minutesAgo(310),
      updatedAt: minutesAgo(110),
      messages: [
        {
          id: 'msg-9',
          authorName: 'Beatriz Nogueira',
          authorRole: 'AGENT',
          authorId: 'agent-beatriz',
          content:
            'Oi Diego! A regra de exportação foi atualizada ontem pela segurança da informação. Já enviei o pedido de liberação para a sua diretoria e deixei o chamado em espera até o ok formal.',
          isInternalNote: false,
          createdAt: minutesAgo(112),
        },
        {
          id: 'msg-10',
          authorName: 'Sistema',
          authorRole: 'SYSTEM',
          content:
            'Beatriz Nogueira colocou o chamado em espera — Motivo: Aguardando aprovação da gestão para inclusão no grupo DLP-Export-Ops.',
          isInternalNote: false,
          createdAt: minutesAgo(110),
        },
      ],
    },
    {
      id: 'tkt-1005',
      code: 'OS-2026-0005',
      title: 'Fila de impressão travada na multifuncional do 3º andar',
      description:
        'Todos os documentos enviados para a impressora HP LaserJet do corredor norte ficam em estado "Spooling" e não saem na bandeja.',
      requesterName: 'Fernanda Ribeiro',
      requesterDepartment: 'Recursos Humanos',
      requesterEmail: 'fernanda.ribeiro@empresa.com.br',
      assetTag: 'PRN-3A-002',
      categoryId: 'cat-prn',
      priority: 'LOW',
      status: 'OPEN',
      assignedAgentId: null,
      slaDeadline: hoursFromNow(21.0),
      createdAt: minutesAgo(62),
      updatedAt: minutesAgo(62),
      messages: [
        {
          id: 'msg-11',
          authorName: 'Fernanda Ribeiro',
          authorRole: 'REQUESTER',
          content:
            'Já verificamos papel e toner, ambos estão cheios, mas a fila não anda em nenhum computador do andar.',
          isInternalNote: false,
          createdAt: minutesAgo(62),
        },
      ],
    },
    {
      id: 'tkt-1006',
      code: 'OS-2026-0006',
      title: 'Configuração de caixa de e-mail compartilhada para equipe de compras',
      description:
        'Criar alias compras@empresa.com.br com acesso compartilhado para 4 analistas e configurar assinatura padrão no Outlook.',
      requesterName: 'Renato Oliveira',
      requesterDepartment: 'Compras',
      requesterEmail: 'renato.oliveira@empresa.com.br',
      assetTag: 'NB-CMP-014',
      categoryId: 'cat-sys',
      priority: 'LOW',
      status: 'RESOLVED',
      assignedAgentId: 'agent-beatriz',
      slaDeadline: hoursFromNow(14),
      createdAt: minutesAgo(520),
      updatedAt: minutesAgo(140),
      resolvedAt: minutesAgo(140),
      satisfactionRating: 5,
      messages: [
        {
          id: 'msg-12',
          authorName: 'Beatriz Nogueira',
          authorRole: 'AGENT',
          authorId: 'agent-beatriz',
          content:
            'Caixa compartilhada criada no Exchange, permissões aplicadas aos 4 membros da lista e validação de envio/recebimento testada com sucesso.',
          isInternalNote: false,
          createdAt: minutesAgo(160),
        },
        {
          id: 'msg-13',
          authorName: 'Renato Oliveira',
          authorRole: 'REQUESTER',
          content: 'Perfeito, já apareceu no Outlook de todo mundo aqui. Muito obrigado!',
          isInternalNote: false,
          createdAt: minutesAgo(145),
        },
        {
          id: 'msg-14',
          authorName: 'Sistema',
          authorRole: 'SYSTEM',
          content: 'Beatriz Nogueira marcou o chamado como Resolvido.',
          isInternalNote: false,
          createdAt: minutesAgo(140),
        },
      ],
    },
  ];
}
