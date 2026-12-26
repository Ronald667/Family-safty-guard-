import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {SafetyService} from './services/safety.service';
import {Lock} from './components/lock';
import {Calculator} from './components/calculator';
import {Sos} from './components/sos';
import {Reports} from './components/reports';
import {Resources} from './components/resources';
import {ChildSafety} from './components/child-safety';
import {AiAssistant} from './components/ai-assistant';
import {BiometricModal} from './components/biometric-modal';
import {PwaInstall} from './components/pwa-install';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [
    CommonModule,
    MatIconModule,
    Lock,
    Calculator,
    Sos,
    Reports,
    Resources,
    ChildSafety,
    AiAssistant,
    BiometricModal,
    PwaInstall,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  safety = inject(SafetyService);

  setTab(tab: 'sos' | 'reports' | 'resources' | 'family' | 'ai') {
    this.safety.activeTab.set(tab);
  }

  lockApp() {
    this.safety.isLocked.set(true);
  }

  quickExit() {
    this.safety.quickExit();
  }
}
