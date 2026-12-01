export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'ON_HOLD' | 'RESOLVED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AgentAvailability = 'AVAILABLE' | 'BUSY' | 'AWAY';

export type ActorMode = 'AGENT' | 'REQUESTER';

export interface SupportAgent {
  id: string;
  name: string;
  email: string;
  specialty: string;
  initials: string;
  availability: AgentAvailability;
  shift: string;
  resolvedToday: number;
}

export interface TicketCategory {
  id: string;
  name: string;
  defaultSlaHours: number;
}

export interface TicketMessage {
  id: string;
  authorName: string;
  authorRole: 'REQUESTER' | 'AGENT' | 'SYSTEM';
  authorId?: string;
  content: string;
  isInternalNote: boolean;
  createdAt: string; // ISO string
}

export interface Ticket {
  id: string;
  code: string; // e.g., OS-2026-0001
  title: string;
  description: string;
  requesterName: string;
  requesterDepartment: string;
  requesterEmail: string;
  assetTag?: string; // e.g., NB-FIN-042
  categoryId: string;
  priority: TicketPriority;
  status: TicketStatus;
  holdReason?: string;
  holdSince?: string;
  assignedAgentId: string | null;
  slaDeadline: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  satisfactionRating?: number;
  messages: TicketMessage[];
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  requesterName: string;
  requesterDepartment: string;
  requesterEmail: string;
  assetTag?: string;
  categoryId: string;
  priority: TicketPriority;
  assignedAgentId: string | null;
}

export interface CreateAgentPayload {
  name: string;
  email: string;
  specialty: string;
  shift: string;
  availability: AgentAvailability;
}
