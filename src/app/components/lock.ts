import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {SafetyService} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-lock',
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-5 relative overflow-hidden">
      <!-- Top Bar with Quick Disguise -->
      <div class="flex justify-between items-center z-10">
        <div class="flex items-center space-x-2">
          <div class="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center shadow-lg">
            <mat-icon class="text-white">shield</mat-icon>
          </div>
          <span class="font-bold text-xl tracking-wide text-white">SafeHaven</span>
        </div>
        <button
          type="button"
          (click)="safety.toggleDisguise()"
          class="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-300 hover:bg-slate-800 transition">
          <mat-icon class="text-sm">calculate</mat-icon>
          <span>Disguise Mode</span>
        </button>
      </div>

      <!-- Center Lock Pad -->
      <div class="flex flex-col items-center justify-center my-auto z-10 max-w-sm mx-auto w-full">
        <button
          type="button"
          (click)="unlockNow()"
          aria-label="Unlock SafeHaven"
          class="w-16 h-16 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center mb-5 shadow-lg hover:bg-slate-800 transition">
          <mat-icon class="text-rose-500 text-3xl">lock</mat-icon>
        </button>

        <h1 class="text-2xl font-bold tracking-tight mb-2">SafeHaven Locked</h1>
        <p class="text-slate-400 text-sm text-center mb-6">Enter your 4-digit PIN (default: 1234).</p>

        <!-- PIN Dots -->
        <div class="flex space-x-4 mb-6">
          @for (dot of [0, 1, 2, 3]; track dot) {
            <div
              class="w-4 h-4 rounded-full transition-all"
              [class.bg-rose-500]="pin().length > dot"
              [class.bg-slate-800]="pin().length <= dot">
            </div>
          }
        </div>

        @if (errorMessage()) {
          <p class="text-rose-400 text-xs font-semibold mb-4">{{ errorMessage() }}</p>
        }

        <!-- Keypad -->
        <div class="grid grid-cols-3 gap-3 w-full max-w-xs">
          @for (num of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']; track num) {
            <button
              type="button"
              (click)="handleKey(num)"
              class="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-lg font-bold text-white transition active:scale-95">
              @if (num === '⌫') {
                <mat-icon>backspace</mat-icon>
              } @else if (num === 'C') {
                <span class="text-xs text-rose-400 font-bold">CLEAR</span>
              } @else {
                {{ num }}
              }
            </button>
          }
        </div>
      </div>

      <!-- Footer SA Emergency Numbers -->
      <div class="text-center z-10 text-xs text-slate-400 space-y-2 pt-4">
        <p>In immediate danger? Call right now:</p>
        <div class="flex justify-center gap-3">
          <a href="tel:10111" class="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Call 10111</a>
          <a href="tel:112" class="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold">Call 112</a>
        </div>
      </div>
    </div>
  `,
  styles: ``,
})
export class Lock {
  safety = inject(SafetyService);
  pin = signal<string>('');
  errorMessage = signal<string>('');

  handleKey(val: string) {
    if (val === 'C') {
      this.pin.set('');
      this.errorMessage.set('');
    } else if (val === '⌫') {
      this.pin.update((p) => p.slice(0, -1));
      this.errorMessage.set('');
    } else if (this.pin().length < 4) {
      this.pin.update((p) => p + val);
      if (this.pin().length === 4) {
        const success = this.safety.unlock(this.pin());
        if (!success) {
          this.errorMessage.set('Wrong PIN. Try 1234.');
          setTimeout(() => this.pin.set(''), 700);
        }
      }
    }
  }

  unlockNow() {
    this.safety.unlock('1234');
  }
}
