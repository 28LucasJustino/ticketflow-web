import { Component, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Ticket, TicketStatus } from '../../models/ticket.model';
import { TicketStoreService } from '../../services/ticket-store.service';
import {
  PriorityIndicatorComponent,
  StatusBadgeComponent,
} from '../status-badge/status-badge.component';

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent, PriorityIndicatorComponent],
  template: `
    <section
      class="bg-keylime-wash rounded-[14px] p-5 sm:p-7 flex flex-col gap-4"
      aria-label="Fila de chamados de TI"
    >
      <!-- Header -->
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="eyebrow-label mb-1">FILA DE CHAMADOS</p>
          <p class="text-[13px] text-charcoal/75 m-0 tabular-nums">
            {{ store.filteredTickets().length }} de {{ store.tickets().length }} chamados visíveis
          </p>
        </div>

        @if (hasActiveFilters()) {
          <button
            type="button"
            (click)="clearFilters()"
            class="text-[12px] text-forest-ink underline underline-offset-4 cursor-pointer hover:text-forest-shadow"
          >
            Limpar filtros
          </button>
        }
      </div>

      <!-- Search -->
      <div class="relative">
        <svg
          class="w-4 h-4 text-forest-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="7.2" cy="7.2" r="4.8" stroke="currentColor" stroke-width="1.5" />
          <path
            d="M11 11l3 3"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <input
          type="search"
          [ngModel]="store.searchQuery()"
          (ngModelChange)="store.searchQuery.set($event)"
          placeholder="Buscar OS, assunto, solicitante ou atendente..."
          class="field-input pl-10 pr-4 py-2.5 text-[13px]"
          aria-label="Buscar chamados"
        />
      </div>

      <!-- Status filter pills -->
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por status">
        @for (opt of statusFilters; track opt.value) {
          <button
            type="button"
            (click)="store.statusFilter.set(opt.value)"
            class="rounded-full px-3 py-1.5 text-[12px] leading-tight transition-colors cursor-pointer inline-flex items-center gap-1.5"
            [class]="
              store.statusFilter() === opt.value
                ? 'bg-forest-ink text-cream-paper'
                : 'bg-cream-paper text-forest-ink hover:bg-mint-veil'
            "
          >
            <span>{{ opt.label }}</span>
            <span
              class="tabular-nums text-[11px]"
              [class]="
                store.statusFilter() === opt.value ? 'text-cream-paper/80' : 'text-forest-ink/65'
              "
            >
              {{ countForStatus(opt.value) }}
            </span>
          </button>
        }
      </div>

      <!-- Agent filter -->
      <div class="flex items-center gap-2">
        <label for="agent-filter-select" class="text-[12px] text-forest-ink/80 shrink-0">
          Atendente:
        </label>
        <select
          id="agent-filter-select"
          [ngModel]="store.agentFilter()"
          (ngModelChange)="store.agentFilter.set($event)"
          class="field-input py-1.5 px-3 text-[13px]"
        >
          <option value="ALL">Todos os atendentes</option>
          <option value="UNASSIGNED">Sem atendente (fila geral)</option>
          @for (agent of store.agents(); track agent.id) {
            <option [value]="agent.id">{{ agent.name }}</option>
          }
        </select>
      </div>

      <!-- Tickets stack -->
      <div class="flex flex-col gap-3 max-h-[680px] overflow-y-auto botanical-scroll pr-0.5">
        @for (ticket of store.filteredTickets(); track ticket.id) {
          @let isSelected = store.selectedTicketId() === ticket.id;
          @let agent = store.getAgentById(ticket.assignedAgentId);
          @let sla = store.getSlaSummary(ticket);
          @let publicMsgCount = visibleMessageCount(ticket);

          <button
            type="button"
            (click)="onSelect(ticket)"
            class="w-full text-left rounded-[14px] p-5 transition-colors cursor-pointer relative overflow-hidden"
            [class]="
              isSelected
                ? 'bg-mint-veil text-charcoal'
                : 'bg-cream-paper text-charcoal hover:bg-cream-paper/80'
            "
            [attr.aria-current]="isSelected ? 'true' : null"
          >
            <!-- Left selection bar -->
            @if (isSelected) {
              <span
                class="absolute left-0 top-3 bottom-3 w-[3.5px] rounded-r-full bg-forest-ink"
                aria-hidden="true"
              ></span>
            }

            <!-- Top row: OS Code + Status -->
            <div class="flex items-center justify-between gap-2 mb-2.5">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-[12px] font-semibold text-forest-ink tabular-nums tracking-tight">
                  {{ ticket.code }}
                </span>
                @if (isSelected) {
                  <span class="text-[11px] text-forest-ink/80 bg-cream-paper rounded-full px-2 py-0.5">
                    Selecionado
                  </span>
                }
              </div>
              <app-status-badge [status]="ticket.status" [compact]="true" />
            </div>

            <!-- Title -->
            <h3
              class="font-sans text-[15px] font-medium text-forest-ink leading-[1.35] m-0 mb-2 line-clamp-2"
            >
              {{ ticket.title }}
            </h3>

            <!-- Requester + Category -->
            <p class="text-[12.5px] text-charcoal/75 m-0 mb-3 truncate">
              {{ ticket.requesterName }} · {{ ticket.requesterDepartment }} ·
              {{ store.getCategoryById(ticket.categoryId)?.name }}
            </p>

            <!-- Hold reason snippet if ON_HOLD -->
            @if (ticket.status === 'ON_HOLD' && ticket.holdReason) {
              <div
                class="rounded-[10px] bg-slate-hush/55 px-3 py-2 mb-3 text-[12px] text-forest-ink leading-snug line-clamp-2"
              >
                <span class="font-semibold">Em espera:</span> {{ ticket.holdReason }}
              </div>
            }

            <!-- Footer metadata -->
            <div
              class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-mist/90 text-[12px]"
            >
              <div class="flex items-center gap-2 min-w-0">
                @if (agent) {
                  <span
                    class="w-6 h-6 rounded-full bg-forest-ink text-cream-paper text-[10px] font-semibold inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    {{ agent.initials }}
                  </span>
                  <span class="text-charcoal truncate">{{ agent.name }}</span>
                } @else {
                  <span
                    class="w-6 h-6 rounded-full bg-keylime-wash text-forest-ink text-[11px] inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    ?
                  </span>
                  <span class="text-charcoal/65 italic">Sem atendente</span>
                }
              </div>

              <div class="flex items-center gap-3 shrink-0">
                <app-priority-indicator [priority]="ticket.priority" />
                <span
                  class="tabular-nums text-[11.5px]"
                  [class]="sla.isUrgent ? 'text-forest-shadow font-semibold' : 'text-charcoal/65'"
                >
                  {{ sla.label }}
                </span>
                <span
                  class="inline-flex items-center gap-1 text-charcoal/65 tabular-nums"
                  title="Mensagens na conversa"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3 4.5C3 3.7 3.7 3 4.5 3h7c.8 0 1.5.7 1.5 1.5v5c0 .8-.7 1.5-1.5 1.5H7l-2.8 2.2c-.3.2-.7 0-.7-.4V11H4.5C3.7 11 3 10.3 3 9.5v-5z"
                      stroke="currentColor"
                      stroke-width="1.3"
                      stroke-linejoin="round"
                    />
                  </svg>
                  {{ publicMsgCount }}
                </span>
              </div>
            </div>
          </button>
        } @empty {
          <div class="bg-cream-paper rounded-[14px] p-8 text-center">
            <p class="eyebrow-label mb-2">NENHUM CHAMADO ENCONTRADO</p>
            <p class="text-[14px] text-charcoal/75 m-0 mb-4">
              Nenhum chamado corresponde aos filtros selecionados no momento.
            </p>
            <button type="button" (click)="clearFilters()" class="btn-cream text-[13px]">
              Mostrar todos os chamados
            </button>
          </div>
        }
      </div>
    </section>
  `,
})
export class TicketListComponent {
  readonly store = inject(TicketStoreService);
  readonly ticketSelected = output<string>();

  readonly statusFilters: { value: TicketStatus | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'OPEN', label: 'Abertos' },
    { value: 'IN_PROGRESS', label: 'Em atendimento' },
    { value: 'ON_HOLD', label: 'Em espera' },
    { value: 'RESOLVED', label: 'Resolvidos' },
  ];

  countForStatus(status: TicketStatus | 'ALL'): number {
    const m = this.store.metrics();
    switch (status) {
      case 'ALL':
        return m.total;
      case 'OPEN':
        return m.open;
      case 'IN_PROGRESS':
        return m.inProgress;
      case 'ON_HOLD':
        return m.onHold;
      case 'RESOLVED':
        return m.resolved;
    }
  }

  hasActiveFilters(): boolean {
    return (
      this.store.searchQuery().trim().length > 0 ||
      this.store.statusFilter() !== 'ALL' ||
      this.store.agentFilter() !== 'ALL'
    );
  }

  clearFilters(): void {
    this.store.searchQuery.set('');
    this.store.statusFilter.set('ALL');
    this.store.agentFilter.set('ALL');
  }

  visibleMessageCount(ticket: Ticket): number {
    return ticket.messages.filter((m) => m.authorRole !== 'SYSTEM' && !m.isInternalNote).length;
  }

  onSelect(ticket: Ticket): void {
    this.store.selectTicket(ticket.id);
    this.ticketSelected.emit(ticket.id);
  }
}
