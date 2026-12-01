import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AgentAvailability, SupportAgent } from '../../models/ticket.model';
import { TicketStoreService } from '../../services/ticket-store.service';

@Component({
  selector: 'app-agents-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-panel">
      <!-- Left: Roster of Test IT Agents (8 cols) -->
      <section class="lg:col-span-8 bg-keylime-wash rounded-[14px] p-6 sm:p-9 space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="eyebrow-label mb-2">EQUIPE DE SUPORTE · ATENDENTES TESTE</p>
            <h2
              class="font-serif-editorial text-[36px] sm:text-[44px] leading-[1.1] tracking-[-0.02em] text-forest-ink m-0"
            >
              Atendentes de TI
            </h2>
          </div>
          <span class="pill-badge bg-cream-paper text-forest-ink tabular-nums">
            {{ store.agents().length }} atendentes cadastrados
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (agent of store.agents(); track agent.id) {
            @let stats = store.getAgentStats(agent.id);
            @let isCurrent =
              store.actorMode() === 'AGENT' && store.activeAgentId() === agent.id;

            <article
              class="rounded-[14px] p-6 flex flex-col justify-between gap-5 transition-colors"
              [class]="isCurrent ? 'bg-mint-veil' : 'bg-cream-paper'"
            >
              <div class="space-y-4">
                <!-- Agent top row -->
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <span
                      class="w-11 h-11 rounded-full bg-forest-ink text-cream-paper text-[14px] font-semibold inline-flex items-center justify-center shrink-0"
                    >
                      {{ agent.initials }}
                    </span>
                    <div class="min-w-0">
                      <h3
                        class="font-serif-editorial text-[26px] leading-[1.15] text-forest-ink m-0 truncate"
                      >
                        {{ agent.name }}
                      </h3>
                      <p class="text-[12.5px] text-charcoal/70 m-0 truncate">
                        {{ agent.specialty }}
                      </p>
                    </div>
                  </div>

                  @if (isCurrent) {
                    <span
                      class="rounded-full bg-forest-ink text-cream-paper px-3 py-1 text-[11px] shrink-0"
                    >
                      Ativo agora
                    </span>
                  }
                </div>

                <!-- Contact + Shift -->
                <div class="text-[12.5px] text-charcoal/75 space-y-1">
                  <p class="m-0 truncate">{{ agent.email }}</p>
                  <p class="m-0 tabular-nums">Turno: {{ agent.shift }}</p>
                </div>

                <!-- Availability Pills -->
                <div class="flex flex-wrap gap-1.5" role="group" aria-label="Status do atendente">
                  @for (opt of availabilityOptions; track opt.value) {
                    <button
                      type="button"
                      (click)="setAvailability(agent, opt.value)"
                      class="rounded-full px-3 py-1 text-[11.5px] cursor-pointer transition-colors"
                      [class]="
                        agent.availability === opt.value
                          ? 'bg-forest-ink text-cream-paper'
                          : isCurrent
                            ? 'bg-cream-paper/85 text-forest-ink hover:bg-cream-paper'
                            : 'bg-keylime-wash text-forest-ink hover:bg-mint-veil'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>

                <!-- Workload metrics -->
                <div
                  class="grid grid-cols-3 gap-2 pt-3 border-t border-border-mist text-center tabular-nums"
                >
                  <div>
                    <div class="text-[20px] font-light font-serif-editorial text-forest-ink leading-tight">
                      {{ stats.assignedActive }}
                    </div>
                    <div class="text-[11px] text-charcoal/70">Ativos</div>
                  </div>
                  <div>
                    <div class="text-[20px] font-light font-serif-editorial text-forest-ink leading-tight">
                      {{ stats.onHold }}
                    </div>
                    <div class="text-[11px] text-charcoal/70">Em espera</div>
                  </div>
                  <div>
                    <div class="text-[20px] font-light font-serif-editorial text-forest-ink leading-tight">
                      {{ agent.resolvedToday }}
                    </div>
                    <div class="text-[11px] text-charcoal/70">Resolvidos</div>
                  </div>
                </div>
              </div>

              <!-- Actions -->
              <div class="flex flex-wrap items-center gap-2 pt-2">
                @if (!isCurrent) {
                  <button
                    type="button"
                    (click)="activateAgent(agent)"
                    class="btn-forest text-[12.5px] py-2 px-4 flex-1"
                  >
                    Atuar como {{ agent.name.split(' ')[0] }}
                  </button>
                }
                <button
                  type="button"
                  (click)="inspectAgentQueue(agent)"
                  class="btn-cream text-[12.5px] py-2 px-4"
                  [class.w-full]="isCurrent"
                >
                  Ver fila ({{ stats.total }})
                </button>
              </div>
            </article>
          }
        </div>
      </section>

      <!-- Right: Add Test Agent Form on Sage Mist (4 cols) -->
      <aside class="lg:col-span-4 bg-sage-mist rounded-[14px] p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div class="space-y-5">
          <div>
            <p class="eyebrow-label mb-2">NOVO ATENDENTE TESTE</p>
            <h2
              class="font-serif-editorial text-[34px] leading-[1.12] tracking-[-0.015em] text-forest-ink m-0 mb-2"
            >
              Adicionar técnico à equipe
            </h2>
            <p class="text-[13.5px] text-charcoal/85 m-0">
              Cadastre novos atendentes de teste para simular atribuições, trocas de responsável e respostas nos chamados.
            </p>
          </div>

          <form (ngSubmit)="createAgent()" class="space-y-4">
            <div>
              <label for="agent-name" class="block text-[12.5px] font-medium text-forest-ink mb-1.5">
                Nome completo *
              </label>
              <input
                id="agent-name"
                name="name"
                type="text"
                required
                [(ngModel)]="newName"
                placeholder="Ex: Juliana Martins"
                class="field-input"
              />
            </div>

            <div>
              <label for="agent-email" class="block text-[12.5px] font-medium text-forest-ink mb-1.5">
                E-mail corporativo *
              </label>
              <input
                id="agent-email"
                name="email"
                type="email"
                required
                [(ngModel)]="newEmail"
                placeholder="juliana.martins@ticketflow.ti"
                class="field-input"
              />
            </div>

            <div>
              <label for="agent-spec" class="block text-[12.5px] font-medium text-forest-ink mb-1.5">
                Especialidade de TI
              </label>
              <input
                id="agent-spec"
                name="specialty"
                type="text"
                [(ngModel)]="newSpecialty"
                placeholder="Ex: Suporte N1, MacOS & Google Workspace"
                class="field-input"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="agent-shift" class="block text-[12.5px] font-medium text-forest-ink mb-1.5">
                  Turno
                </label>
                <input
                  id="agent-shift"
                  name="shift"
                  type="text"
                  [(ngModel)]="newShift"
                  placeholder="08:00 – 17:00"
                  class="field-input"
                />
              </div>

              <div>
                <label for="agent-avail" class="block text-[12.5px] font-medium text-forest-ink mb-1.5">
                  Status inicial
                </label>
                <select
                  id="agent-avail"
                  name="availability"
                  [(ngModel)]="newAvailability"
                  class="field-input"
                >
                  @for (opt of availabilityOptions; track opt.value) {
                    <option [value]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </div>
            </div>

            @if (formError()) {
              <p class="text-[12.5px] text-forest-shadow m-0">{{ formError() }}</p>
            }

            <button type="submit" class="btn-forest w-full mt-2">
              <span>Cadastrar atendente teste</span>
              <svg class="w-4 h-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 3.5v9M3.5 8h9"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </form>
        </div>

        <div class="rounded-[14px] bg-cream-paper/90 p-4 text-[12.5px] text-charcoal/80 leading-relaxed">
          <p class="eyebrow-label mb-1">COMO TESTAR</p>
          Clique em <strong>Atuar como...</strong> em qualquer cartão ao lado para assumir a identidade desse atendente e responder chamados em nome dele.
        </div>
      </aside>
    </div>
  `,
})
export class AgentsPanelComponent {
  readonly store = inject(TicketStoreService);
  readonly openAgentTickets = output<string>();
  readonly notify = output<string>();

  newName = '';
  newEmail = '';
  newSpecialty = '';
  newShift = '08:00 – 17:00';
  newAvailability: AgentAvailability = 'AVAILABLE';
  readonly formError = signal<string>('');

  readonly availabilityOptions: { value: AgentAvailability; label: string }[] = [
    { value: 'AVAILABLE', label: 'Disponível' },
    { value: 'BUSY', label: 'Em atendimento' },
    { value: 'AWAY', label: 'Pausa' },
  ];

  setAvailability(agent: SupportAgent, status: AgentAvailability): void {
    this.store.updateAgentAvailability(agent.id, status);
    this.notify.emit(`Disponibilidade de ${agent.name} atualizada.`);
  }

  activateAgent(agent: SupportAgent): void {
    this.store.setActorAsAgent(agent.id);
    this.notify.emit(`Você agora está operando como ${agent.name}.`);
  }

  inspectAgentQueue(agent: SupportAgent): void {
    this.store.agentFilter.set(agent.id);
    this.store.statusFilter.set('ALL');
    const first = this.store.filteredTickets()[0];
    if (first) {
      this.store.selectTicket(first.id);
    }
    this.openAgentTickets.emit(agent.id);
  }

  createAgent(): void {
    if (!this.newName.trim() || !this.newEmail.trim()) {
      this.formError.set('Informe ao menos o nome e o e-mail do atendente.');
      return;
    }
    this.formError.set('');
    const created = this.store.addAgent({
      name: this.newName,
      email: this.newEmail,
      specialty: this.newSpecialty,
      shift: this.newShift,
      availability: this.newAvailability,
    });
    this.newName = '';
    this.newEmail = '';
    this.newSpecialty = '';
    this.newShift = '08:00 – 17:00';
    this.newAvailability = 'AVAILABLE';
    this.notify.emit(`Atendente teste ${created.name} adicionado à equipe.`);
  }
}
