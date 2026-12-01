import { Component, HostListener, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SLA_HOURS_BY_PRIORITY } from '../../data/seed-data';
import { CreateTicketPayload, Ticket, TicketPriority } from '../../models/ticket.model';
import { TicketStoreService } from '../../services/ticket-store.service';

@Component({
  selector: 'app-new-ticket-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-forest-ink/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-ticket-title"
      (click)="onBackdropClick($event)"
    >
      <div
        class="w-full max-w-[660px] max-h-[92vh] overflow-y-auto botanical-scroll bg-cream-paper rounded-[14px] animate-panel"
        (click)="$event.stopPropagation()"
      >
        <!-- Keylime Header -->
        <div class="bg-keylime-wash px-7 py-6 sm:px-9 sm:py-7 flex items-start justify-between gap-4">
          <div>
            <p class="eyebrow-label mb-2">NOVA ORDEM DE SERVIÇO · TI</p>
            <h2 id="new-ticket-title" class="font-serif-editorial text-[34px] sm:text-[40px] leading-[1.15] tracking-[-0.01em] text-forest-ink m-0">
              Abrir chamado de TI
            </h2>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="w-9 h-9 rounded-full bg-cream-paper text-forest-ink inline-flex items-center justify-center cursor-pointer hover:bg-mint-veil transition-colors shrink-0"
            aria-label="Fechar janela"
          >
            <svg class="w-4 h-4" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>

        <!-- Form Body -->
        <form (ngSubmit)="submit()" class="p-7 sm:p-9 space-y-5">
          <div>
            <label for="ticket-title" class="block text-[13px] font-medium text-forest-ink mb-1.5">
              Assunto do chamado *
            </label>
            <input
              id="ticket-title"
              name="title"
              type="text"
              required
              [(ngModel)]="title"
              placeholder="Ex: Sem acesso à rede Wi-Fi corporativa na sala 204"
              class="field-input"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="ticket-category" class="block text-[13px] font-medium text-forest-ink mb-1.5">
                Categoria de TI *
              </label>
              <select
                id="ticket-category"
                name="categoryId"
                [(ngModel)]="categoryId"
                class="field-input"
              >
                @for (cat of store.categories(); track cat.id) {
                  <option [value]="cat.id">{{ cat.name }}</option>
                }
              </select>
            </div>

            <div>
              <label for="ticket-agent" class="block text-[13px] font-medium text-forest-ink mb-1.5">
                Atendente inicial
              </label>
              <select
                id="ticket-agent"
                name="assignedAgentId"
                [(ngModel)]="assignedAgentId"
                class="field-input"
              >
                <option value="">Deixar na fila geral (sem atendente)</option>
                @for (agent of store.agents(); track agent.id) {
                  <option [value]="agent.id">{{ agent.name }} — {{ agent.specialty }}</option>
                }
              </select>
            </div>
          </div>

          <!-- Priority selector -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-[13px] font-medium text-forest-ink">Prioridade e SLA estimado *</span>
              <span class="text-[12px] text-charcoal/70 tabular-nums">
                Prazo automático: {{ slaHours() }}h
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              @for (opt of priorityOptions; track opt.value) {
                <button
                  type="button"
                  (click)="priority = opt.value"
                  class="rounded-[14px] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                  [class]="
                    priority === opt.value
                      ? 'bg-forest-ink text-cream-paper'
                      : 'bg-keylime-wash/70 text-forest-ink hover:bg-mint-veil'
                  "
                >
                  <div class="text-[13px] font-medium">{{ opt.label }}</div>
                  <div
                    class="text-[11px] tabular-nums mt-0.5"
                    [class]="priority === opt.value ? 'text-cream-paper/80' : 'text-forest-ink/70'"
                  >
                    SLA {{ opt.sla }}h
                  </div>
                </button>
              }
            </div>
          </div>

          <!-- Requester info -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-border-mist">
            <div>
              <label for="req-name" class="block text-[13px] font-medium text-forest-ink mb-1.5">
                Solicitante *
              </label>
              <input
                id="req-name"
                name="requesterName"
                type="text"
                required
                [(ngModel)]="requesterName"
                placeholder="Seu nome completo"
                class="field-input"
              />
            </div>
            <div>
              <label for="req-dept" class="block text-[13px] font-medium text-forest-ink mb-1.5">
                Departamento
              </label>
              <input
                id="req-dept"
                name="requesterDepartment"
                type="text"
                [(ngModel)]="requesterDepartment"
                placeholder="Ex: Financeiro, RH..."
                class="field-input"
              />
            </div>
            <div>
              <label for="req-asset" class="block text-[13px] font-medium text-forest-ink mb-1.5">
                Patrimônio / Equip.
              </label>
              <input
                id="req-asset"
                name="assetTag"
                type="text"
                [(ngModel)]="assetTag"
                placeholder="Ex: NB-TI-019"
                class="field-input"
              />
            </div>
          </div>

          <div>
            <label for="ticket-desc" class="block text-[13px] font-medium text-forest-ink mb-1.5">
              Descrição detalhada do problema *
            </label>
            <textarea
              id="ticket-desc"
              name="description"
              rows="4"
              required
              [(ngModel)]="description"
              placeholder="Descreva o que aconteceu, mensagens de erro exibidas e desde quando o problema ocorre..."
              class="field-input resize-y"
            ></textarea>
          </div>

          @if (errorMsg()) {
            <div class="rounded-[14px] bg-slate-hush/60 px-4 py-3 text-[13px] text-forest-ink">
              {{ errorMsg() }}
            </div>
          }

          <div class="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-border-mist">
            <button type="button" (click)="close.emit()" class="btn-cream">Cancelar</button>
            <button type="submit" class="btn-forest">
              <span>Registrar chamado</span>
              <svg class="w-4 h-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3.5 8h9M8.5 4l4 4-4 4"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class NewTicketModalComponent {
  readonly store = inject(TicketStoreService);
  readonly close = output<void>();
  readonly created = output<Ticket>();

  title = '';
  categoryId = this.store.categories()[0]?.id ?? 'cat-net';
  priority: TicketPriority = 'MEDIUM';
  assignedAgentId = '';
  requesterName = 'Lucas Silva';
  requesterDepartment = 'Operações';
  requesterEmail = 'lucas.silva@empresa.com.br';
  assetTag = '';
  description = '';

  readonly errorMsg = signal<string>('');

  readonly priorityOptions: { value: TicketPriority; label: string; sla: number }[] = [
    { value: 'LOW', label: 'Baixa', sla: SLA_HOURS_BY_PRIORITY.LOW },
    { value: 'MEDIUM', label: 'Média', sla: SLA_HOURS_BY_PRIORITY.MEDIUM },
    { value: 'HIGH', label: 'Alta', sla: SLA_HOURS_BY_PRIORITY.HIGH },
    { value: 'CRITICAL', label: 'Crítica', sla: SLA_HOURS_BY_PRIORITY.CRITICAL },
  ];

  slaHours(): number {
    return SLA_HOURS_BY_PRIORITY[this.priority];
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }

  submit(): void {
    if (!this.title.trim() || !this.requesterName.trim() || !this.description.trim()) {
      this.errorMsg.set('Preencha o assunto, o nome do solicitante e a descrição do problema.');
      return;
    }

    const payload: CreateTicketPayload = {
      title: this.title,
      description: this.description,
      requesterName: this.requesterName,
      requesterDepartment: this.requesterDepartment,
      requesterEmail: this.requesterEmail,
      assetTag: this.assetTag,
      categoryId: this.categoryId,
      priority: this.priority,
      assignedAgentId: this.assignedAgentId ? this.assignedAgentId : null,
    };

    const ticket = this.store.createTicket(payload);
    this.created.emit(ticket);
    this.close.emit();
  }
}
