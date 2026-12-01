import { Injectable, computed, effect, signal } from '@angular/core';
import {
  ActorMode,
  AgentAvailability,
  CreateAgentPayload,
  CreateTicketPayload,
  SupportAgent,
  Ticket,
  TicketCategory,
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from '../models/ticket.model';
import {
  INITIAL_AGENTS,
  INITIAL_CATEGORIES,
  SLA_HOURS_BY_PRIORITY,
  createInitialTickets,
} from '../data/seed-data';

const STORAGE_KEY = 'ticketflow_ti_state_v1';

interface PersistedState {
  tickets: Ticket[];
  agents: SupportAgent[];
  activeAgentId: string;
  actorMode: ActorMode;
  nextSequence: number;
}

@Injectable({ providedIn: 'root' })
export class TicketStoreService {
  readonly categories = signal<TicketCategory[]>(INITIAL_CATEGORIES);
  readonly agents = signal<SupportAgent[]>(INITIAL_AGENTS);
  readonly tickets = signal<Ticket[]>(createInitialTickets());
  readonly selectedTicketId = signal<string | null>(null);
  readonly activeAgentId = signal<string>(INITIAL_AGENTS[0].id);
  readonly actorMode = signal<ActorMode>('AGENT');
  private readonly nextSequence = signal<number>(7);

  // Filters
  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<TicketStatus | 'ALL'>('ALL');
  readonly agentFilter = signal<string>('ALL'); // 'ALL' | 'UNASSIGNED' | agentId

  readonly activeAgent = computed<SupportAgent>(
    () => this.agents().find((a) => a.id === this.activeAgentId()) ?? this.agents()[0]
  );

  readonly filteredTickets = computed<Ticket[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const agent = this.agentFilter();

    return this.tickets()
      .filter((t) => {
        if (status !== 'ALL' && t.status !== status) return false;
        if (agent === 'UNASSIGNED' && t.assignedAgentId !== null) return false;
        if (agent !== 'ALL' && agent !== 'UNASSIGNED' && t.assignedAgentId !== agent) return false;

        if (!query) return true;
        const assigned = this.getAgentById(t.assignedAgentId)?.name.toLowerCase() ?? '';
        const category = this.getCategoryById(t.categoryId)?.name.toLowerCase() ?? '';
        return (
          t.code.toLowerCase().includes(query) ||
          t.title.toLowerCase().includes(query) ||
          t.requesterName.toLowerCase().includes(query) ||
          t.requesterDepartment.toLowerCase().includes(query) ||
          assigned.includes(query) ||
          category.includes(query) ||
          (t.holdReason?.toLowerCase().includes(query) ?? false)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  });

  readonly selectedTicket = computed<Ticket | null>(() => {
    const id = this.selectedTicketId();
    if (!id) return null;
    return this.tickets().find((t) => t.id === id) ?? null;
  });

  readonly metrics = computed(() => {
    const list = this.tickets();
    return {
      total: list.length,
      open: list.filter((t) => t.status === 'OPEN').length,
      inProgress: list.filter((t) => t.status === 'IN_PROGRESS').length,
      onHold: list.filter((t) => t.status === 'ON_HOLD').length,
      resolved: list.filter((t) => t.status === 'RESOLVED').length,
      unassigned: list.filter((t) => !t.assignedAgentId && t.status !== 'RESOLVED').length,
    };
  });

  constructor() {
    this.restoreFromStorage();

    // Ensure a ticket is selected initially if available
    if (!this.selectedTicketId() && this.tickets().length > 0) {
      this.selectedTicketId.set(this.tickets()[0].id);
    }

    effect(() => {
      const payload: PersistedState = {
        tickets: this.tickets(),
        agents: this.agents(),
        activeAgentId: this.activeAgentId(),
        actorMode: this.actorMode(),
        nextSequence: this.nextSequence(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors in restricted environments
      }
    });
  }

  private restoreFromStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.agents) && parsed.agents.length > 0) {
        this.agents.set(parsed.agents);
      }
      if (Array.isArray(parsed.tickets) && parsed.tickets.length > 0) {
        this.tickets.set(parsed.tickets);
      }
      if (parsed.activeAgentId && this.agents().some((a) => a.id === parsed.activeAgentId)) {
        this.activeAgentId.set(parsed.activeAgentId);
      }
      if (parsed.actorMode === 'AGENT' || parsed.actorMode === 'REQUESTER') {
        this.actorMode.set(parsed.actorMode);
      }
      if (typeof parsed.nextSequence === 'number' && parsed.nextSequence > 0) {
        this.nextSequence.set(parsed.nextSequence);
      }
    } catch {
      // Fallback to seed data
    }
  }

  resetDemoData(): void {
    const freshTickets = createInitialTickets();
    this.agents.set([...INITIAL_AGENTS]);
    this.tickets.set(freshTickets);
    this.activeAgentId.set(INITIAL_AGENTS[0].id);
    this.actorMode.set('AGENT');
    this.nextSequence.set(7);
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.agentFilter.set('ALL');
    this.selectedTicketId.set(freshTickets[0]?.id ?? null);
  }

  getAgentById(id: string | null): SupportAgent | undefined {
    if (!id) return undefined;
    return this.agents().find((a) => a.id === id);
  }

  getCategoryById(id: string): TicketCategory | undefined {
    return this.categories().find((c) => c.id === id);
  }

  getAgentStats(agentId: string) {
    const list = this.tickets().filter((t) => t.assignedAgentId === agentId);
    return {
      assignedActive: list.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length,
      onHold: list.filter((t) => t.status === 'ON_HOLD').length,
      resolved: list.filter((t) => t.status === 'RESOLVED').length,
      total: list.length,
    };
  }

  selectTicket(ticketId: string): void {
    this.selectedTicketId.set(ticketId);
  }

  setActorAsAgent(agentId: string): void {
    this.activeAgentId.set(agentId);
    this.actorMode.set('AGENT');
  }

  setActorAsRequester(): void {
    this.actorMode.set('REQUESTER');
  }

  createTicket(payload: CreateTicketPayload): Ticket {
    const seq = this.nextSequence();
    this.nextSequence.set(seq + 1);
    const now = new Date();
    const slaHours = SLA_HOURS_BY_PRIORITY[payload.priority];
    const deadline = new Date(now.getTime() + slaHours * 60 * 60 * 1000);
    const code = `OS-2026-${String(seq).padStart(4, '0')}`;
    const assigned = payload.assignedAgentId ? this.getAgentById(payload.assignedAgentId) : undefined;

    const initialMessages: TicketMessage[] = [
      {
        id: `msg-${Date.now()}-1`,
        authorName: payload.requesterName.trim(),
        authorRole: 'REQUESTER',
        content: payload.description.trim(),
        isInternalNote: false,
        createdAt: now.toISOString(),
      },
    ];

    if (assigned) {
      initialMessages.push({
        id: `msg-${Date.now()}-2`,
        authorName: 'Sistema',
        authorRole: 'SYSTEM',
        content: `Chamado direcionado na abertura para ${assigned.name}.`,
        isInternalNote: false,
        createdAt: now.toISOString(),
      });
    }

    const newTicket: Ticket = {
      id: `tkt-${Date.now()}`,
      code,
      title: payload.title.trim(),
      description: payload.description.trim(),
      requesterName: payload.requesterName.trim(),
      requesterDepartment: payload.requesterDepartment.trim() || 'Geral',
      requesterEmail: payload.requesterEmail.trim() || 'solicitante@empresa.com.br',
      assetTag: payload.assetTag?.trim() || undefined,
      categoryId: payload.categoryId,
      priority: payload.priority,
      status: assigned ? 'IN_PROGRESS' : 'OPEN',
      assignedAgentId: payload.assignedAgentId,
      slaDeadline: deadline.toISOString(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      messages: initialMessages,
    };

    this.tickets.update((list) => [newTicket, ...list]);
    this.statusFilter.set('ALL');
    this.agentFilter.set('ALL');
    this.searchQuery.set('');
    this.selectedTicketId.set(newTicket.id);
    return newTicket;
  }

  assignAgent(ticketId: string, agentId: string | null): void {
    const now = new Date().toISOString();
    const targetAgent = agentId ? this.getAgentById(agentId) : undefined;
    const actorName = this.actorMode() === 'AGENT' ? this.activeAgent().name : 'Solicitante';

    this.tickets.update((list) =>
      list.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        if (ticket.assignedAgentId === agentId) return ticket;

        const nextStatus: TicketStatus =
          agentId && ticket.status === 'OPEN' ? 'IN_PROGRESS' : ticket.status;

        const systemContent = targetAgent
          ? `${actorName} atribuiu o chamado para ${targetAgent.name}${
              nextStatus !== ticket.status ? ' e iniciou o atendimento' : ''
            }.`
          : `${actorName} devolveu o chamado para a fila geral sem atendente.`;

        return {
          ...ticket,
          assignedAgentId: agentId,
          status: nextStatus,
          updatedAt: now,
          messages: [
            ...ticket.messages,
            {
              id: `msg-${Date.now()}`,
              authorName: 'Sistema',
              authorRole: 'SYSTEM',
              content: systemContent,
              isInternalNote: false,
              createdAt: now,
            },
          ],
        };
      })
    );
  }

  updateStatus(ticketId: string, newStatus: TicketStatus, holdReason?: string): void {
    const now = new Date().toISOString();
    const actorName =
      this.actorMode() === 'AGENT'
        ? this.activeAgent().name
        : this.tickets().find((t) => t.id === ticketId)?.requesterName ?? 'Solicitante';

    const statusLabels: Record<TicketStatus, string> = {
      OPEN: 'Aberto',
      IN_PROGRESS: 'Em atendimento',
      ON_HOLD: 'Em espera',
      RESOLVED: 'Resolvido',
    };

    let resolvedByAgentId: string | null = null;

    this.tickets.update((list) =>
      list.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;

        const trimmedReason = holdReason?.trim() || 'Aguardando retorno do solicitante';
        const isGoingToHold = newStatus === 'ON_HOLD';
        const isResolving = newStatus === 'RESOLVED' && ticket.status !== 'RESOLVED';

        if (isResolving && ticket.assignedAgentId) {
          resolvedByAgentId = ticket.assignedAgentId;
        }

        const systemContent = isGoingToHold
          ? `${actorName} colocou o chamado em espera — Motivo: ${trimmedReason}.`
          : ticket.status === 'ON_HOLD' && newStatus === 'IN_PROGRESS'
            ? `${actorName} tirou o chamado da espera e retomou o atendimento.`
            : `${actorName} alterou o status para ${statusLabels[newStatus]}.`;

        return {
          ...ticket,
          status: newStatus,
          holdReason: isGoingToHold ? trimmedReason : undefined,
          holdSince: isGoingToHold ? now : undefined,
          resolvedAt: newStatus === 'RESOLVED' ? now : undefined,
          updatedAt: now,
          messages: [
            ...ticket.messages,
            {
              id: `msg-${Date.now()}`,
              authorName: 'Sistema',
              authorRole: 'SYSTEM',
              content: systemContent,
              isInternalNote: false,
              createdAt: now,
            },
          ],
        };
      })
    );

    if (resolvedByAgentId) {
      this.agents.update((agents) =>
        agents.map((a) =>
          a.id === resolvedByAgentId ? { ...a, resolvedToday: a.resolvedToday + 1 } : a
        )
      );
    }
  }

  sendMessage(
    ticketId: string,
    content: string,
    options: {
      isInternalNote?: boolean;
      putOnHoldAfter?: boolean;
      holdReason?: string;
    } = {}
  ): void {
    const trimmed = content.trim();
    if (!trimmed) return;

    const now = new Date().toISOString();
    const mode = this.actorMode();
    const agent = this.activeAgent();

    this.tickets.update((list) =>
      list.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;

        const isInternal = mode === 'AGENT' && Boolean(options.isInternalNote);
        const authorName = mode === 'AGENT' ? agent.name : ticket.requesterName;
        const authorRole = mode === 'AGENT' ? 'AGENT' : 'REQUESTER';

        const nextMessages: TicketMessage[] = [
          ...ticket.messages,
          {
            id: `msg-${Date.now()}`,
            authorName,
            authorRole,
            authorId: mode === 'AGENT' ? agent.id : undefined,
            content: trimmed,
            isInternalNote: isInternal,
            createdAt: now,
          },
        ];

        let nextStatus = ticket.status;
        let nextHoldReason = ticket.holdReason;
        let nextHoldSince = ticket.holdSince;
        let nextAssignedAgentId = ticket.assignedAgentId;

        // If an agent replies to an unassigned open ticket, automatically claim & start progress
        if (mode === 'AGENT' && !isInternal && !nextAssignedAgentId) {
          nextAssignedAgentId = agent.id;
        }
        if (mode === 'AGENT' && !isInternal && nextStatus === 'OPEN') {
          nextStatus = 'IN_PROGRESS';
        }

        // If requester replies while ticket was ON_HOLD, automatically resume to IN_PROGRESS
        if (mode === 'REQUESTER' && nextStatus === 'ON_HOLD') {
          nextStatus = 'IN_PROGRESS';
          nextHoldReason = undefined;
          nextHoldSince = undefined;
          nextMessages.push({
            id: `msg-${Date.now() + 1}`,
            authorName: 'Sistema',
            authorRole: 'SYSTEM',
            content: `${ticket.requesterName} respondeu ao atendimento — chamado retomado automaticamente da espera.`,
            isInternalNote: false,
            createdAt: now,
          });
        }

        // Optional shortcut: reply and place on hold
        if (mode === 'AGENT' && !isInternal && options.putOnHoldAfter) {
          const reason = options.holdReason?.trim() || 'Aguardando retorno do solicitante';
          nextStatus = 'ON_HOLD';
          nextHoldReason = reason;
          nextHoldSince = now;
          nextMessages.push({
            id: `msg-${Date.now() + 2}`,
            authorName: 'Sistema',
            authorRole: 'SYSTEM',
            content: `${agent.name} colocou o chamado em espera — Motivo: ${reason}.`,
            isInternalNote: false,
            createdAt: now,
          });
        }

        return {
          ...ticket,
          status: nextStatus,
          holdReason: nextHoldReason,
          holdSince: nextHoldSince,
          assignedAgentId: nextAssignedAgentId,
          updatedAt: now,
          messages: nextMessages,
        };
      })
    );
  }

  rateTicket(ticketId: string, rating: number): void {
    const now = new Date().toISOString();
    this.tickets.update((list) =>
      list.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        return {
          ...ticket,
          satisfactionRating: rating,
          updatedAt: now,
        };
      })
    );
  }

  addAgent(payload: CreateAgentPayload): SupportAgent {
    const parts = payload.name.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : payload.name.trim().slice(0, 2).toUpperCase();

    const newAgent: SupportAgent = {
      id: `agent-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      specialty: payload.specialty.trim() || 'Suporte Geral N1',
      initials,
      availability: payload.availability,
      shift: payload.shift.trim() || '08:00 – 17:00',
      resolvedToday: 0,
    };

    this.agents.update((list) => [...list, newAgent]);
    return newAgent;
  }

  updateAgentAvailability(agentId: string, availability: AgentAvailability): void {
    this.agents.update((list) =>
      list.map((a) => (a.id === agentId ? { ...a, availability } : a))
    );
  }

  formatRelativeTime(isoDate: string): string {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.max(0, Math.floor(diffMs / 60000));
    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `há ${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `há ${diffDays}d`;
  }

  formatClockTime(isoDate: string): string {
    return new Date(isoDate).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getSlaSummary(ticket: Ticket): { label: string; isUrgent: boolean; isBreached: boolean } {
    if (ticket.status === 'RESOLVED') {
      return { label: 'SLA cumprido', isUrgent: false, isBreached: false };
    }
    if (ticket.status === 'ON_HOLD') {
      return { label: 'SLA pausado', isUrgent: false, isBreached: false };
    }
    const remainingMs = new Date(ticket.slaDeadline).getTime() - Date.now();
    if (remainingMs <= 0) {
      return { label: 'SLA vencido', isUrgent: true, isBreached: true };
    }
    const mins = Math.floor(remainingMs / 60000);
    if (mins < 60) {
      return { label: `Restam ${mins} min`, isUrgent: true, isBreached: false };
    }
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return {
      label: remMins > 0 ? `Restam ${hours}h ${remMins}m` : `Restam ${hours}h`,
      isUrgent: hours < 2,
      isBreached: false,
    };
  }
}
