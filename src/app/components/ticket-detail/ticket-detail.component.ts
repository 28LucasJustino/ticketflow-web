import { Component, computed, effect, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HOLD_REASON_PRESETS, QUICK_REPLY_TEMPLATES } from '../../data/seed-data';
import { Ticket, TicketMessage, TicketStatus } from '../../models/ticket.model';
import { TicketStoreService } from '../../services/ticket-store.service';
import {
  PriorityIndicatorComponent,
  StatusBadgeComponent,
} from '../status-badge/status-badge.component';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent, PriorityIndicatorComponent],
  template: `
    <section
      class="bg-slate-hush rounded-[14px] p-5 sm:p-8 flex flex-col gap-5"
      aria-label="Detalhes do chamado selecionado"
    >
      @if (ticket(); as current) {
        @let assignedAgent = store.getAgentById(current.assignedAgentId);
        @let category = store.getCategoryById(current.categoryId);
        @let sla = store.getSlaSummary(current);

        <!-- Mobile back bar -->
        <div class="flex items-center justify-between lg:hidden">
          <button
            type="button"
            (click)="backToList.emit()"
            class="pill-badge bg-cream-paper text-forest-ink cursor-pointer"
          >
            ← Voltar para fila
          </button>
          <span class="eyebrow-label">CHAMADO SELECIONADO</span>
        </div>

        <!-- CARD 1: Overview, Status & Agent Controls -->
        <article class="bg-cream-paper rounded-[14px] p-6 sm:p-8 animate-panel">
          <!-- Eyebrow + Meta Pills -->
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="pill-badge bg-keylime-wash text-forest-ink font-semibold tabular-nums">
                {{ current.code }}
              </span>
              @if (category) {
                <span class="pill-badge bg-cream-paper text-forest-ink border border-border-mist">
                  {{ category.name }}
                </span>
              }
              <app-status-badge [status]="current.status" />
            </div>

            <div class="flex items-center gap-3 text-[12.5px] text-charcoal/70 tabular-nums">
              <span>Aberto {{ store.formatRelativeTime(current.createdAt) }}</span>
              <span class="text-border-mist">•</span>
              <span [class]="sla.isUrgent ? 'text-forest-shadow font-semibold' : 'text-forest-ink'">
                {{ sla.label }}
              </span>
            </div>
          </div>

          <!-- Editorial Serif Title -->
          <h2
            class="font-serif-editorial text-[32px] sm:text-[38px] leading-[1.15] tracking-[-0.015em] text-forest-ink m-0 mb-3"
          >
            {{ current.title }}
          </h2>

          <p class="text-[14.5px] text-charcoal leading-[1.6] m-0 mb-6">
            {{ current.description }}
          </p>

          <!-- ON HOLD BANNER -->
          @if (current.status === 'ON_HOLD') {
            <div
              class="rounded-[14px] bg-slate-hush/65 p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div class="space-y-1">
                <p class="eyebrow-label m-0 flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M6 4v8M10 4v8"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                    />
                  </svg>
                  CHAMADO EM ESPERA · SLA PAUSADO
                </p>
                <p class="text-[14px] text-forest-ink m-0">
                  {{ current.holdReason || 'Aguardando retorno para continuidade.' }}
                </p>
                @if (current.holdSince) {
                  <p class="text-[12px] text-forest-ink/75 m-0 tabular-nums">
                    Em espera {{ store.formatRelativeTime(current.holdSince) }}
                  </p>
                }
              </div>

              <button
                type="button"
                (click)="resumeTicket(current)"
                class="btn-forest text-[13px] py-2.5 px-4 shrink-0"
              >
                Retomar atendimento
              </button>
            </div>
          }

          <!-- Status Action Bar -->
          <div class="pt-5 border-t border-border-mist mb-6">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span class="eyebrow-label">FLUXO DO CHAMADO</span>
              <span class="text-[12px] text-charcoal/65">
                Altere o estado ou coloque em espera com motivo registrado
              </span>
            </div>

            <div class="flex flex-wrap gap-2">
              @for (st of statusActions; track st.value) {
                <button
                  type="button"
                  (click)="onClickStatus(current, st.value)"
                  class="rounded-[14px] px-4 py-2.5 text-[13px] transition-colors cursor-pointer inline-flex items-center gap-2"
                  [class]="statusButtonClass(current.status, st.value)"
                >
                  <span>{{ st.label }}</span>
                </button>
              }
            </div>

            <!-- Inline Hold Reason Form -->
            @if (showHoldForm()) {
              <div class="mt-4 rounded-[14px] bg-keylime-wash p-5 space-y-3.5 animate-panel">
                <div class="flex items-center justify-between gap-2">
                  <p class="eyebrow-label m-0">MOTIVO PARA DEIXAR EM ESPERA</p>
                  <button
                    type="button"
                    (click)="showHoldForm.set(false)"
                    class="text-[12px] text-forest-ink underline underline-offset-4 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>

                <div class="flex flex-wrap gap-1.5">
                  @for (preset of holdPresets; track preset) {
                    <button
                      type="button"
                      (click)="holdReasonDraft = preset"
                      class="rounded-full px-3 py-1.5 text-[12px] cursor-pointer transition-colors"
                      [class]="
                        holdReasonDraft === preset
                          ? 'bg-forest-ink text-cream-paper'
                          : 'bg-cream-paper text-forest-ink hover:bg-mint-veil'
                      "
                    >
                      {{ preset }}
                    </button>
                  }
                </div>

                <div class="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    [(ngModel)]="holdReasonDraft"
                    placeholder="Descreva o motivo da espera (ex: aguardando teste do usuário)..."
                    class="field-input flex-1 text-[13px]"
                    (keydown.enter)="confirmHold(current)"
                  />
                  <button
                    type="button"
                    (click)="confirmHold(current)"
                    class="btn-forest text-[13px] py-2.5 px-5 shrink-0"
                  >
                    Confirmar espera
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Metadata + Technician Assignment Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-border-mist">
            <!-- Requester & Asset -->
            <div class="space-y-3">
              <div>
                <p class="eyebrow-label mb-1">SOLICITANTE</p>
                <p class="text-[14px] font-medium text-forest-ink m-0">
                  {{ current.requesterName }}
                </p>
                <p class="text-[12.5px] text-charcoal/70 m-0">
                  {{ current.requesterDepartment }} · {{ current.requesterEmail }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-4 pt-1">
                <div>
                  <p class="eyebrow-label mb-1">PRIORIDADE</p>
                  <app-priority-indicator [priority]="current.priority" />
                </div>
                <div>
                  <p class="eyebrow-label mb-1">EQUIPAMENTO</p>
                  <span class="text-[13px] text-charcoal tabular-nums">
                    {{ current.assetTag || 'Não informado' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Assigned Technician Controls -->
            <div class="bg-keylime-wash/75 rounded-[14px] p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <p class="eyebrow-label m-0">ATENDENTE RESPONSÁVEL</p>
                @if (
                  store.actorMode() === 'AGENT' &&
                  current.assignedAgentId !== store.activeAgentId()
                ) {
                  <button
                    type="button"
                    (click)="claimTicket(current)"
                    class="rounded-full bg-forest-ink text-cream-paper px-3 py-1 text-[11.5px] cursor-pointer hover:bg-forest-shadow transition-colors"
                  >
                    Assumir para mim
                  </button>
                }
              </div>

              <div class="flex items-center gap-2.5">
                @if (assignedAgent) {
                  <span
                    class="w-8 h-8 rounded-full bg-forest-ink text-cream-paper text-[11px] font-semibold inline-flex items-center justify-center shrink-0"
                  >
                    {{ assignedAgent.initials }}
                  </span>
                } @else {
                  <span
                    class="w-8 h-8 rounded-full bg-cream-paper text-forest-ink text-[12px] inline-flex items-center justify-center shrink-0"
                  >
                    ?
                  </span>
                }

                <select
                  aria-label="Selecionar atendente responsável"
                  [ngModel]="current.assignedAgentId ?? ''"
                  (ngModelChange)="onAssignChange(current, $event)"
                  class="field-input py-2 px-3 text-[13px]"
                >
                  <option value="">Sem atendente (fila geral)</option>
                  @for (agent of store.agents(); track agent.id) {
                    <option [value]="agent.id">
                      {{ agent.name }} · {{ agent.specialty }}
                    </option>
                  }
                </select>
              </div>

              @if (assignedAgent) {
                <p class="text-[12px] text-forest-ink/80 m-0">
                  {{ assignedAgent.specialty }} · Turno {{ assignedAgent.shift }}
                </p>
              } @else {
                <p class="text-[12px] text-charcoal/70 m-0">
                  Aguardando triagem. Selecione um atendente teste ou clique em "Assumir para mim".
                </p>
              }
            </div>
          </div>
        </article>

        <!-- CARD 2: Conversation Timeline & Reply Composer -->
        <article class="bg-cream-paper rounded-[14px] p-6 sm:p-8 flex flex-col gap-5">
          <!-- Conversation Header + Persona Switcher -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-mist">
            <div>
              <p class="eyebrow-label mb-1">ATENDIMENTO E CONVERSA</p>
              <h3 class="font-serif-editorial text-[26px] leading-[1.2] text-forest-ink m-0">
                Respostas entre TI e Solicitante
              </h3>
            </div>

            <!-- Quick Toggle: Reply as Agent vs Test Reply as Requester -->
            <div
              class="inline-flex rounded-full bg-keylime-wash p-1 self-start sm:self-auto"
              role="group"
              aria-label="Alternar papel de resposta"
            >
              <button
                type="button"
                (click)="store.setActorAsAgent(store.activeAgentId())"
                class="rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer"
                [class]="
                  store.actorMode() === 'AGENT'
                    ? 'bg-forest-ink text-cream-paper'
                    : 'text-forest-ink hover:bg-mint-veil/70'
                "
              >
                Atendente ({{ store.activeAgent().name.split(' ')[0] }})
              </button>
              <button
                type="button"
                (click)="store.setActorAsRequester()"
                class="rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer"
                [class]="
                  store.actorMode() === 'REQUESTER'
                    ? 'bg-forest-ink text-cream-paper'
                    : 'text-forest-ink hover:bg-mint-veil/70'
                "
              >
                Solicitante ({{ current.requesterName.split(' ')[0] }})
              </button>
            </div>
          </div>

          <!-- Hidden internal notes notice in Requester view -->
          @if (store.actorMode() === 'REQUESTER' && hiddenInternalNotesCount() > 0) {
            <div class="rounded-[12px] bg-keylime-wash/50 px-4 py-2.5 text-[12px] text-forest-ink/80">
              Visualizando como solicitante: {{ hiddenInternalNotesCount() }}
              {{ hiddenInternalNotesCount() === 1 ? 'nota interna da equipe de TI está oculta' : 'notas internas da equipe de TI estão ocultas' }}.
            </div>
          }

          <!-- Messages Timeline -->
          <div class="flex flex-col gap-3.5 max-h-[380px] overflow-y-auto botanical-scroll pr-1">
            @for (msg of visibleMessages(); track msg.id) {
              @if (msg.authorRole === 'SYSTEM') {
                <div class="flex items-center gap-3 py-1">
                  <span class="h-[1px] flex-1 bg-border-mist"></span>
                  <span class="text-[11.5px] text-charcoal/65 text-center max-w-[80%]">
                    {{ msg.content }} ·
                    <span class="tabular-nums">{{ store.formatClockTime(msg.createdAt) }}</span>
                  </span>
                  <span class="h-[1px] flex-1 bg-border-mist"></span>
                </div>
              } @else if (msg.isInternalNote) {
                <div class="rounded-[14px] bg-mint-veil p-4 sm:p-5">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2">
                      <span class="eyebrow-label flex items-center gap-1">
                        <svg class="w-3 h-3" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <rect
                            x="3.5"
                            y="7"
                            width="9"
                            height="6.5"
                            rx="1.5"
                            stroke="currentColor"
                            stroke-width="1.5"
                          />
                          <path
                            d="M5.5 7V5.2a2.5 2.5 0 015 0V7"
                            stroke="currentColor"
                            stroke-width="1.5"
                          />
                        </svg>
                        NOTA INTERNA · TI
                      </span>
                      <span class="text-[12.5px] font-medium text-forest-ink">
                        {{ msg.authorName }}
                      </span>
                    </div>
                    <span class="text-[11.5px] text-forest-ink/70 tabular-nums">
                      {{ store.formatClockTime(msg.createdAt) }}
                    </span>
                  </div>
                  <p class="text-[13.5px] text-charcoal leading-[1.55] m-0 whitespace-pre-line">
                    {{ msg.content }}
                  </p>
                </div>
              } @else if (msg.authorRole === 'AGENT') {
                <div class="rounded-[14px] bg-keylime-wash p-4 sm:p-5">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2">
                      <span class="text-[13px] font-semibold text-forest-ink">
                        {{ msg.authorName }}
                      </span>
                      <span class="rounded-full bg-cream-paper text-forest-ink px-2.5 py-0.5 text-[11px]">
                        Atendente TI
                      </span>
                    </div>
                    <span class="text-[11.5px] text-forest-ink/70 tabular-nums">
                      {{ store.formatClockTime(msg.createdAt) }}
                    </span>
                  </div>
                  <p class="text-[14px] text-charcoal leading-[1.55] m-0 whitespace-pre-line">
                    {{ msg.content }}
                  </p>
                </div>
              } @else {
                <div class="rounded-[14px] bg-cream-paper border border-border-mist p-4 sm:p-5">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2">
                      <span class="text-[13px] font-semibold text-charcoal">
                        {{ msg.authorName }}
                      </span>
                      <span class="rounded-full bg-keylime-wash text-forest-ink px-2.5 py-0.5 text-[11px]">
                        Solicitante
                      </span>
                    </div>
                    <span class="text-[11.5px] text-charcoal/60 tabular-nums">
                      {{ store.formatClockTime(msg.createdAt) }}
                    </span>
                  </div>
                  <p class="text-[14px] text-charcoal leading-[1.55] m-0 whitespace-pre-line">
                    {{ msg.content }}
                  </p>
                </div>
              }
            }
          </div>

          <!-- Satisfaction Rating when Resolved -->
          @if (current.status === 'RESOLVED') {
            <div
              class="rounded-[14px] bg-keylime-wash p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p class="eyebrow-label mb-1">CHAMADO RESOLVIDO</p>
                <p class="text-[13.5px] text-forest-ink m-0">
                  @if (current.satisfactionRating) {
                    Atendimento avaliado com {{ current.satisfactionRating }} de 5.
                  } @else {
                    Como foi o suporte recebido neste chamado?
                  }
                </p>
              </div>
              <div class="flex items-center gap-2">
                <div class="flex items-center gap-1" role="group" aria-label="Avaliar atendimento">
                  @for (star of [1, 2, 3, 4, 5]; track star) {
                    <button
                      type="button"
                      (click)="rate(current, star)"
                      class="w-8 h-8 rounded-full text-[13px] font-medium tabular-nums cursor-pointer transition-colors"
                      [class]="
                        (current.satisfactionRating ?? 0) >= star
                          ? 'bg-forest-ink text-cream-paper'
                          : 'bg-cream-paper text-forest-ink hover:bg-mint-veil'
                      "
                      [attr.aria-label]="'Nota ' + star"
                    >
                      {{ star }}
                    </button>
                  }
                </div>
                <button
                  type="button"
                  (click)="reopenTicket(current)"
                  class="btn-cream text-[12.5px] py-1.5 px-3"
                >
                  Reabrir
                </button>
              </div>
            </div>
          }

          <!-- Reply Composer -->
          <div class="pt-4 border-t border-border-mist space-y-3">
            <!-- Quick Reply Templates (Agent Mode) -->
            @if (store.actorMode() === 'AGENT') {
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11.5px] text-charcoal/65 mr-1">Respostas rápidas:</span>
                @for (tpl of quickTemplates; track tpl.label) {
                  <button
                    type="button"
                    (click)="applyTemplate(tpl.text)"
                    class="rounded-full bg-keylime-wash/80 hover:bg-mint-veil text-forest-ink px-3 py-1 text-[12px] cursor-pointer transition-colors"
                  >
                    {{ tpl.label }}
                  </button>
                }
              </div>
            } @else {
              <p class="text-[12px] text-forest-ink/80 m-0">
                Você está respondendo como <strong>{{ current.requesterName }}</strong> (Solicitante).
                @if (current.status === 'ON_HOLD') {
                  Enviar uma resposta retomará automaticamente o chamado da espera.
                }
              </p>
            }

            <textarea
              rows="3"
              [(ngModel)]="replyDraft"
              (keydown.control.enter)="sendReply(current, false)"
              [placeholder]="
                store.actorMode() === 'AGENT'
                  ? isInternalNote
                    ? 'Escreva uma nota técnica interna (visível apenas para atendentes de TI)...'
                    : 'Escreva a resposta de ' + store.activeAgent().name + ' para o solicitante...'
                  : 'Escreva uma resposta para o atendente de TI...'
              "
              class="field-input resize-y"
              [class.bg-mint-veil/40]="store.actorMode() === 'AGENT' && isInternalNote"
            ></textarea>

            <div class="flex flex-wrap items-center justify-between gap-3">
              @if (store.actorMode() === 'AGENT') {
                <label class="inline-flex items-center gap-2 text-[13px] text-forest-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    [(ngModel)]="isInternalNote"
                    class="w-4 h-4 accent-[#0f3e17] rounded cursor-pointer"
                  />
                  <span>Nota interna (oculta para o solicitante)</span>
                </label>
              } @else {
                <span class="text-[12px] text-charcoal/60">Dica: Ctrl + Enter para enviar</span>
              }

              <div class="flex flex-wrap items-center gap-2.5 ml-auto">
                @if (store.actorMode() === 'AGENT' && !isInternalNote && current.status !== 'ON_HOLD') {
                  <button
                    type="button"
                    [disabled]="!replyDraft.trim()"
                    (click)="sendReply(current, true)"
                    class="btn-cream text-[13px] py-2.5 px-4"
                  >
                    Responder e deixar em espera
                  </button>
                }
                <button
                  type="button"
                  [disabled]="!replyDraft.trim()"
                  (click)="sendReply(current, false)"
                  class="btn-forest text-[13px] py-2.5 px-5"
                >
                  <span>
                    {{
                      store.actorMode() === 'AGENT'
                        ? isInternalNote
                          ? 'Salvar nota interna'
                          : 'Enviar resposta'
                        : 'Responder ao atendente'
                    }}
                  </span>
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
            </div>
          </div>
        </article>
      } @else {
        <!-- Empty selection state -->
        <div class="bg-cream-paper rounded-[14px] p-12 text-center">
          <p class="eyebrow-label mb-2">NENHUM CHAMADO SELECIONADO</p>
          <h2 class="font-serif-editorial text-[34px] text-forest-ink m-0 mb-2">
            Selecione um chamado na fila
          </h2>
          <p class="text-[14px] text-charcoal/75 m-0">
            Clique em qualquer ordem de serviço à esquerda para ver os detalhes, atribuir um atendente, colocar em espera ou responder.
          </p>
        </div>
      }
    </section>
  `,
})
export class TicketDetailComponent {
  readonly store = inject(TicketStoreService);
  readonly backToList = output<void>();
  readonly notify = output<string>();

  readonly ticket = computed<Ticket | null>(() => this.store.selectedTicket());
  readonly showHoldForm = signal<boolean>(false);

  holdReasonDraft = HOLD_REASON_PRESETS[0];
  replyDraft = '';
  isInternalNote = false;

  readonly holdPresets = HOLD_REASON_PRESETS;
  readonly quickTemplates = QUICK_REPLY_TEMPLATES;

  readonly statusActions: { value: TicketStatus; label: string }[] = [
    { value: 'OPEN', label: 'Aberto' },
    { value: 'IN_PROGRESS', label: 'Em atendimento' },
    { value: 'ON_HOLD', label: 'Deixar em espera' },
    { value: 'RESOLVED', label: 'Resolvido' },
  ];

  readonly visibleMessages = computed<TicketMessage[]>(() => {
    const current = this.ticket();
    if (!current) return [];
    if (this.store.actorMode() === 'REQUESTER') {
      return current.messages.filter((m) => !m.isInternalNote);
    }
    return current.messages;
  });

  readonly hiddenInternalNotesCount = computed<number>(() => {
    const current = this.ticket();
    if (!current) return 0;
    return current.messages.filter((m) => m.isInternalNote).length;
  });

  constructor() {
    // Reset local composer / hold form when switching selected ticket
    effect(() => {
      this.store.selectedTicketId();
      this.showHoldForm.set(false);
      this.holdReasonDraft = HOLD_REASON_PRESETS[0];
    });
  }

  statusButtonClass(currentStatus: TicketStatus, targetStatus: TicketStatus): string {
    const isActive = currentStatus === targetStatus;
    if (isActive) {
      return 'bg-forest-ink text-cream-paper';
    }
    if (targetStatus === 'ON_HOLD') {
      return 'bg-slate-hush/65 text-forest-ink hover:bg-slate-hush';
    }
    return 'bg-keylime-wash text-forest-ink hover:bg-mint-veil';
  }

  onClickStatus(ticket: Ticket, targetStatus: TicketStatus): void {
    if (targetStatus === 'ON_HOLD') {
      this.holdReasonDraft = ticket.holdReason || HOLD_REASON_PRESETS[0];
      this.showHoldForm.set(true);
      return;
    }
    this.showHoldForm.set(false);
    if (ticket.status === targetStatus) return;
    this.store.updateStatus(ticket.id, targetStatus);
    const labelMap: Record<TicketStatus, string> = {
      OPEN: 'Aberto',
      IN_PROGRESS: 'Em atendimento',
      ON_HOLD: 'Em espera',
      RESOLVED: 'Resolvido',
    };
    this.notify.emit(`${ticket.code} movido para ${labelMap[targetStatus]}.`);
  }

  confirmHold(ticket: Ticket): void {
    const reason = this.holdReasonDraft.trim() || HOLD_REASON_PRESETS[0];
    this.store.updateStatus(ticket.id, 'ON_HOLD', reason);
    this.showHoldForm.set(false);
    this.notify.emit(`${ticket.code} colocado em espera.`);
  }

  resumeTicket(ticket: Ticket): void {
    this.store.updateStatus(ticket.id, 'IN_PROGRESS');
    this.notify.emit(`${ticket.code} retomado para Em atendimento.`);
  }

  reopenTicket(ticket: Ticket): void {
    this.store.updateStatus(ticket.id, 'IN_PROGRESS');
    this.notify.emit(`${ticket.code} reaberto para atendimento.`);
  }

  claimTicket(ticket: Ticket): void {
    const me = this.store.activeAgent();
    this.store.assignAgent(ticket.id, me.id);
    this.notify.emit(`${ticket.code} assumido por ${me.name}.`);
  }

  onAssignChange(ticket: Ticket, agentId: string): void {
    const resolvedId = agentId ? agentId : null;
    this.store.assignAgent(ticket.id, resolvedId);
    const agent = resolvedId ? this.store.getAgentById(resolvedId) : undefined;
    this.notify.emit(
      agent
        ? `${ticket.code} atribuído para ${agent.name}.`
        : `${ticket.code} devolvido para a fila geral.`
    );
  }

  applyTemplate(text: string): void {
    this.replyDraft = text;
  }

  sendReply(ticket: Ticket, putOnHoldAfter: boolean): void {
    if (!this.replyDraft.trim()) return;
    this.store.sendMessage(ticket.id, this.replyDraft, {
      isInternalNote: this.isInternalNote,
      putOnHoldAfter,
      holdReason: 'Aguardando retorno do solicitante',
    });
    this.replyDraft = '';
    if (putOnHoldAfter) {
      this.notify.emit(`Resposta enviada e ${ticket.code} colocado em espera.`);
    } else if (this.store.actorMode() === 'AGENT' && this.isInternalNote) {
      this.notify.emit(`Nota interna salva em ${ticket.code}.`);
    } else {
      this.notify.emit(`Resposta registrada em ${ticket.code}.`);
    }
    this.isInternalNote = false;
  }

  rate(ticket: Ticket, rating: number): void {
    this.store.rateTicket(ticket.id, rating);
    this.notify.emit(`Avaliação ${rating}/5 registrada para ${ticket.code}.`);
  }
}
