import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AgentsPanelComponent } from './components/agents-panel/agents-panel.component';
import { NewTicketModalComponent } from './components/new-ticket-modal/new-ticket-modal.component';
import { TicketDetailComponent } from './components/ticket-detail/ticket-detail.component';
import { TicketListComponent } from './components/ticket-list/ticket-list.component';
import { Ticket, TicketStatus } from './models/ticket.model';
import { TicketStoreService } from './services/ticket-store.service';

type ActiveTab = 'TICKETS' | 'AGENTS';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    FormsModule,
    TicketListComponent,
    TicketDetailComponent,
    AgentsPanelComponent,
    NewTicketModalComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly store = inject(TicketStoreService);

  readonly activeTab = signal<ActiveTab>('TICKETS');
  readonly showNewTicketModal = signal<boolean>(false);
  readonly mobileShowDetail = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  private toastTimer?: ReturnType<typeof setTimeout>;

  openTicketsTab(status?: TicketStatus | 'ALL'): void {
    this.activeTab.set('TICKETS');
    this.mobileShowDetail.set(false);
    if (status !== undefined) {
      this.store.statusFilter.set(status);
      this.store.agentFilter.set('ALL');
      const first = this.store.filteredTickets()[0];
      if (first) {
        this.store.selectTicket(first.id);
      }
    }
  }

  openUnassignedQueue(): void {
    this.activeTab.set('TICKETS');
    this.mobileShowDetail.set(false);
    this.store.statusFilter.set('ALL');
    this.store.agentFilter.set('UNASSIGNED');
    const first = this.store.filteredTickets()[0];
    if (first) {
      this.store.selectTicket(first.id);
    }
  }

  openAgentsTab(): void {
    this.activeTab.set('AGENTS');
  }

  onTicketSelected(): void {
    this.mobileShowDetail.set(true);
  }

  onTicketCreated(ticket: Ticket): void {
    this.activeTab.set('TICKETS');
    this.mobileShowDetail.set(true);
    this.showToast(`Chamado ${ticket.code} aberto com sucesso.`);
  }

  onPersonaSelect(value: string): void {
    if (value === 'REQUESTER') {
      this.store.setActorAsRequester();
      this.showToast('Alternado para visão de Solicitante.');
    } else {
      this.store.setActorAsAgent(value);
      const agent = this.store.getAgentById(value);
      if (agent) {
        this.showToast(`Operando agora como ${agent.name}.`);
      }
    }
  }

  resetDemo(): void {
    this.store.resetDemoData();
    this.activeTab.set('TICKETS');
    this.mobileShowDetail.set(false);
    this.showToast('Dados de demonstração restaurados.');
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3400);
  }
}
