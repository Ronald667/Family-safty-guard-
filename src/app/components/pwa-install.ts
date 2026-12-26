import {ChangeDetectionStrategy, Component, signal, OnDestroy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-pwa-install',
  imports: [CommonModule, MatIconModule],
  template: `
    @if (!isStandalone() && (deferredPrompt() || isIosSafari())) {
      <button
        type="button"
        (click)="onInstallClick()"
        class="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-xs font-semibold text-rose-200 transition shadow-sm"
        title="Install SafeHaven App on your device">
        <mat-icon class="text-xs text-rose-300">install_mobile</mat-icon>
        <span class="hidden md:inline">Install App</span>
      </button>
    }

    @if (showIosModal()) {
      <div
        class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
          <div class="flex justify-between items-center pb-3 border-b border-slate-800">
            <h3 id="ios-install-title" class="text-base font-bold text-white flex items-center space-x-2">
              <mat-icon class="text-rose-400">install_mobile</mat-icon>
              <span>Install SafeHaven</span>
            </h3>
            <button
              type="button"
              (click)="showIosModal.set(false)"
              aria-label="Close install instructions"
              class="text-slate-400 hover:text-white transition">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <p class="text-xs text-slate-300 leading-relaxed">
            Install SafeHaven to your Home Screen for one-tap offline emergency access and full-screen privacy mode.
          </p>

          <ol class="space-y-3 text-xs text-slate-200">
            <li class="flex items-start space-x-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <span class="w-5 h-5 rounded-full bg-rose-600/20 text-rose-300 font-bold flex items-center justify-center shrink-0">1</span>
              <span>Tap the <strong>Share</strong> button in Safari's navigation bar.</span>
            </li>
            <li class="flex items-start space-x-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <span class="w-5 h-5 rounded-full bg-rose-600/20 text-rose-300 font-bold flex items-center justify-center shrink-0">2</span>
              <span>Scroll down and select <strong>Add to Home Screen</strong>.</span>
            </li>
            <li class="flex items-start space-x-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <span class="w-5 h-5 rounded-full bg-rose-600/20 text-rose-300 font-bold flex items-center justify-center shrink-0">3</span>
              <span>Tap <strong>Add</strong> in the top-right corner to finish.</span>
            </li>
          </ol>

          <div class="pt-2 flex justify-end">
            <button
              type="button"
              (click)="showIosModal.set(false)"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-lg shadow-rose-600/25">
              Got It
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PwaInstall implements OnDestroy {
  deferredPrompt = signal<BeforeInstallPromptEvent | null>(null);
  isStandalone = signal<boolean>(false);
  isIosSafari = signal<boolean>(false);
  showIosModal = signal<boolean>(false);

  private readonly onBeforeInstallPrompt = (event: Event) => {
    event.preventDefault();
    this.deferredPrompt.set(event as BeforeInstallPromptEvent);
  };

  private readonly onAppInstalled = () => {
    this.deferredPrompt.set(null);
    this.isStandalone.set(true);
    this.showIosModal.set(false);
  };

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    const nav = window.navigator as Navigator & {standalone?: boolean};
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
    this.isStandalone.set(standalone);

    const ua = nav.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
    this.isIosSafari.set(isIos && isSafari);

    window.addEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
    window.addEventListener('appinstalled', this.onAppInstalled);
  }

  ngOnDestroy() {
    if (typeof window === 'undefined') {
      return;
    }
    window.removeEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.onAppInstalled);
  }

  async onInstallClick() {
    const promptEvent = this.deferredPrompt();
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        this.deferredPrompt.set(null);
      }
      return;
    }

    if (this.isIosSafari()) {
      this.showIosModal.set(true);
    }
  }
}
