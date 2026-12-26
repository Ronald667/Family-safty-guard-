import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ai-assistant',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-4 pb-12 flex flex-col h-[calc(100vh-11rem)]">
      <!-- Header -->
      <div class="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-lg shrink-0">
        <div class="flex items-center space-x-2 text-indigo-400 font-semibold text-xs mb-1">
          <mat-icon class="text-indigo-400 text-sm">smart_toy</mat-icon>
          <span>SOUTH AFRICA SAFETY ADVISOR</span>
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-white">Safety Advisor Chat</h1>
        <p class="text-slate-400 text-xs sm:text-sm mt-1">Needs internet data. In immediate danger, call <strong>10111</strong> or <strong>112</strong> right away.</p>
      </div>

      <!-- Chat Container -->
      <div class="bg-slate-900 border border-slate-800 rounded-2xl flex-1 flex flex-col overflow-hidden shadow-lg">
        <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          @if (messages().length === 0) {
            <div class="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
              <div class="w-14 h-14 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center mb-3">
                <mat-icon class="text-3xl">support_agent</mat-icon>
              </div>
              <h3 class="font-bold text-slate-200 text-base mb-1">Ask a safety question</h3>
              <p class="text-xs text-slate-400 max-w-md mb-5">Simple steps for safety planning, protection orders in South Africa, and keeping notes safely.</p>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                @for (prompt of suggestedPrompts; track prompt) {
                  <button
                    type="button"
                    (click)="sendPrompt(prompt)"
                    class="p-3 text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-200 text-left transition">
                    {{ prompt }}
                  </button>
                }
              </div>
            </div>
          }

          @for (msg of messages(); track msg) {
            <div class="flex" [class.justify-end]="msg.role === 'user'">
              <div
                class="max-w-xl rounded-2xl p-3.5 text-sm"
                [class.bg-indigo-600]="msg.role === 'user'"
                [class.text-white]="msg.role === 'user'"
                [class.bg-slate-950]="msg.role === 'model'"
                [class.text-slate-200]="msg.role === 'model'"
                [class.border]="msg.role === 'model'"
                [class.border-slate-800]="msg.role === 'model'">
                @if (msg.role === 'model') {
                  <div class="flex items-center space-x-1.5 mb-1.5 text-indigo-400 font-semibold text-xs">
                    <mat-icon class="text-xs">smart_toy</mat-icon>
                    <span>Safety Advisor</span>
                  </div>
                }
                <div class="whitespace-pre-wrap leading-relaxed">{{ msg.content }}</div>
              </div>
            </div>
          }

          @if (loading()) {
            <div class="flex justify-start">
              <div class="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 text-slate-400 text-sm flex items-center space-x-2">
                <mat-icon class="animate-spin text-indigo-400 text-base">hourglass_empty</mat-icon>
                <span>Thinking...</span>
              </div>
            </div>
          }
        </div>

        <div class="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2 shrink-0">
          <input
            type="text"
            [(ngModel)]="inputMessage"
            (keydown.enter)="sendMessage()"
            placeholder="Type your question..."
            class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500" />
          <button
            type="button"
            (click)="sendMessage()"
            [disabled]="loading() || !inputMessage.trim()"
            class="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm flex items-center space-x-1 transition">
            <mat-icon class="text-base">send</mat-icon>
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: ``,
})
export class AiAssistant {
  http = inject(HttpClient);
  messages = signal<ChatMessage[]>([]);
  inputMessage = '';
  loading = signal<boolean>(false);

  suggestedPrompts = [
    'How do I make a simple safety plan to leave quickly?',
    'How do I apply for a protection order in South Africa?',
    'How should I keep safe notes on my phone?',
    'Who can I call for free help in South Africa?',
  ];

  sendPrompt(text: string) {
    this.inputMessage = text;
    this.sendMessage();
  }

  sendMessage() {
    const text = this.inputMessage.trim();
    if (!text || this.loading()) return;

    const userMsg: ChatMessage = {role: 'user', content: text};
    this.messages.update((list) => [...list, userMsg]);
    this.inputMessage = '';
    this.loading.set(true);

    this.http
      .post<{reply: string}>('/api/ai-chat', {
        message: text,
        history: this.messages(),
      })
      .subscribe({
        next: (res) => {
          this.messages.update((list) => [...list, {role: 'model', content: res.reply}]);
          this.loading.set(false);
        },
        error: () => {
          this.messages.update((list) => [
            ...list,
            {
              role: 'model',
              content:
                'No connection right now. In immediate danger, call SAPS on 10111 or Emergency 112. For free 24/7 support, call 0800 428 428 or Childline on 116.',
            },
          ]);
          this.loading.set(false);
        },
      });
  }
}
