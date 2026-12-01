import { Component, input } from '@angular/core';
import { TicketPriority, TicketStatus } from '../../models/ticket.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span [class]="badgeClasses()">
      @switch (status()) {
        @case ('OPEN') {
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.6" />
          </svg>
          <span>Aberto</span>
        }
        @case ('IN_PROGRESS') {
          <span class="w-2 h-2 rounded-full bg-forest-ink shrink-0" aria-hidden="true"></span>
          <span>Em atendimento</span>
        }
        @case ('ON_HOLD') {
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M6 4.5v7M10 4.5v7"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
          </svg>
          <span>Em espera</span>
        }
        @case ('RESOLVED') {
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3.5 8.5L6.5 11.5L12.5 5"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>Resolvido</span>
        }
      }
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<TicketStatus>();
  readonly compact = input<boolean>(false);

  badgeClasses(): string {
    const base = this.compact()
      ? 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-normal leading-tight whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-normal leading-tight whitespace-nowrap';

    switch (this.status()) {
      case 'OPEN':
        return `${base} bg-cream-paper text-forest-ink border border-border-mist`;
      case 'IN_PROGRESS':
        return `${base} bg-keylime-wash text-forest-ink`;
      case 'ON_HOLD':
        return `${base} bg-slate-hush text-forest-ink`;
      case 'RESOLVED':
        return `${base} bg-forest-ink text-cream-paper`;
    }
  }
}

@Component({
  selector: 'app-priority-indicator',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center gap-1.5 text-[12px] leading-tight whitespace-nowrap"
      [class]="priority() === 'CRITICAL' ? 'text-forest-shadow font-semibold' : 'text-charcoal/80 font-normal'"
      [attr.aria-label]="'Prioridade ' + label()"
    >
      <span class="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
        <span
          class="w-[2.5px] h-1.5 rounded-full"
          [class]="level() >= 1 ? 'bg-forest-ink' : 'bg-forest-ink/20'"
        ></span>
        <span
          class="w-[2.5px] h-2 rounded-full"
          [class]="level() >= 2 ? 'bg-forest-ink' : 'bg-forest-ink/20'"
        ></span>
        <span
          class="w-[2.5px] h-2.5 rounded-full"
          [class]="level() >= 3 ? 'bg-forest-ink' : 'bg-forest-ink/20'"
        ></span>
        <span
          class="w-[2.5px] h-3 rounded-full"
          [class]="level() >= 4 ? 'bg-forest-shadow' : 'bg-forest-ink/20'"
        ></span>
      </span>
      <span>{{ label() }}</span>
    </span>
  `,
})
export class PriorityIndicatorComponent {
  readonly priority = input.required<TicketPriority>();

  level(): number {
    switch (this.priority()) {
      case 'LOW':
        return 1;
      case 'MEDIUM':
        return 2;
      case 'HIGH':
        return 3;
      case 'CRITICAL':
        return 4;
    }
  }

  label(): string {
    switch (this.priority()) {
      case 'LOW':
        return 'Baixa';
      case 'MEDIUM':
        return 'Média';
      case 'HIGH':
        return 'Alta';
      case 'CRITICAL':
        return 'Crítica';
    }
  }
}
