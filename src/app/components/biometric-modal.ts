import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {SafetyService} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-biometric-modal',
  imports: [CommonModule, MatIconModule],
  template: `
    @if (safety.biometricPromptActive()) {
      <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl flex flex-col items-center text-center">
          <div class="w-16 h-16 rounded-full bg-rose-600/10 border border-rose-500/30 flex items-center justify-center mb-4">
            <mat-icon class="text-rose-500 text-3xl">fingerprint</mat-icon>
          </div>

          <h3 class="text-lg font-bold text-white mb-2">Confirm It Is You</h3>
          <p class="text-slate-300 text-xs mb-5 leading-relaxed">{{ safety.biometricReason() }}</p>

          <div class="w-full space-y-2.5">
            <button
              type="button"
              (click)="confirmBiometric()"
              class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition flex items-center justify-center space-x-2">
              <mat-icon class="text-sm">verified_user</mat-icon>
              <span>Confirm & Continue</span>
            </button>
            <button
              type="button"
              (click)="cancelBiometric()"
              class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition">
              Cancel
            </button>
          </div>

          <p class="text-[11px] text-slate-500 mt-4">Uses your phone's lock check when supported by your browser.</p>
        </div>
      </div>
    }
  `,
  styles: ``,
})
export class BiometricModal {
  safety = inject(SafetyService);

  confirmBiometric() {
    this.safety.resolveBiometric(true);
  }

  cancelBiometric() {
    this.safety.resolveBiometric(false);
  }
}
