import {ChangeDetectionStrategy, Component, inject, signal, computed} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {FormsModule} from '@angular/forms';
import {SafetyService, isValidSaPhone} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sos',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-5 pb-12">
      <!-- Required Clear Disclaimer at Top of SOS Page -->
      <div class="bg-amber-950/90 border border-amber-500/50 rounded-2xl p-4 flex items-start space-x-3 shadow-md">
        <mat-icon class="text-amber-400 shrink-0 mt-0.5">warning</mat-icon>
        <p class="text-sm font-semibold text-amber-100 leading-snug">
          SafeHaven helps you contact help fast. It does not replace calling 10111 / 112 in immediate danger.
        </p>
      </div>

      <!-- Top Header with Safe Exit Call & Quick Exit -->
      <div class="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-lg flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <div>
          <h1 class="text-2xl font-extrabold text-white">Emergency SOS</h1>
          <p class="text-slate-300 text-sm mt-0.5">Tap PANIC SOS to get your GPS location and open Call, SMS, or WhatsApp fast.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="triggerFakeCall()"
            class="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm flex items-center justify-center space-x-2 transition">
            <mat-icon class="text-emerald-400 text-lg">phone_in_talk</mat-icon>
            <span>Simulate Safe Exit Call</span>
          </button>
          <button
            type="button"
            (click)="safety.quickExit()"
            class="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-1.5 transition">
            <mat-icon class="text-lg">exit_to_app</mat-icon>
            <span>Quick Exit</span>
          </button>
        </div>
      </div>

      <!-- Simulated Safe Exit Call Overlay -->
      @if (fakeCallState() !== 'off') {
        <div class="bg-slate-900 border-2 border-emerald-500/60 p-6 rounded-2xl shadow-2xl flex flex-col items-center text-center">
          <div class="w-16 h-16 rounded-full bg-emerald-600/20 text-emerald-400 flex items-center justify-center mb-3">
            <mat-icon class="text-4xl">phone</mat-icon>
          </div>
          @if (fakeCallState() === 'ringing') {
            <h3 class="text-xl font-bold text-white">Incoming Call: Mom</h3>
            <p class="text-slate-400 text-sm mb-5">Pretend call screen to help you leave safely.</p>
            <div class="flex flex-wrap justify-center gap-3 w-full max-w-xs">
              <button
                type="button"
                (click)="endFakeCall()"
                class="flex-1 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 font-bold text-white text-sm transition">
                End Call
              </button>
              <button
                type="button"
                (click)="answerFakeCall()"
                class="flex-1 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold text-white text-sm transition">
                Answer
              </button>
            </div>
          } @else {
            <h3 class="text-xl font-bold text-emerald-300">Connected: Mom</h3>
            <p class="text-slate-200 text-sm mt-2 mb-5 max-w-sm">
              "Hey, I am right outside waiting for you. Come out now when you are ready."
            </p>
            <button
              type="button"
              (click)="endFakeCall()"
              class="px-8 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 font-bold text-white text-sm transition">
              End Call
            </button>
          }
        </div>
      }

      <!-- Real PANIC SOS Action Card -->
      <div class="bg-slate-900 border border-slate-800 p-5 sm:p-7 rounded-2xl shadow-xl space-y-6">
        <div class="flex flex-col items-center text-center">
          <button
            type="button"
            (click)="onPanicTap()"
            class="w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 flex flex-col items-center justify-center shadow-2xl shadow-rose-600/40 border-4 border-rose-300/40 transition cursor-pointer">
            <mat-icon class="text-6xl text-white mb-1">crisis_alert</mat-icon>
            <span class="font-black text-2xl sm:text-3xl tracking-wide text-white">PANIC SOS</span>
            <span class="text-xs text-rose-100 font-semibold mt-1">
              {{ safety.gpsStatus() === 'loading' ? 'Getting GPS...' : 'Tap to Get GPS & Alert' }}
            </span>
          </button>

          <!-- Real GPS Status -->
          <div class="mt-4 w-full max-w-xl text-left">
            @if (safety.gpsStatus() === 'loading') {
              <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-200 flex items-center space-x-2">
                <mat-icon class="text-amber-400 animate-spin text-base">hourglass_empty</mat-icon>
                <span>Getting your GPS location from your phone...</span>
              </div>
            } @else if (safety.gpsStatus() === 'ready' && mapsLink()) {
              <div class="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs sm:text-sm text-emerald-100 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold flex items-center space-x-1.5">
                    <mat-icon class="text-emerald-400 text-base">my_location</mat-icon>
                    <span>GPS location ready</span>
                  </span>
                  @if (safety.currentGpsLocation(); as loc) {
                    <span class="text-[11px] text-emerald-300 font-mono">±{{ loc.accuracy }}m</span>
                  }
                </div>
                <a [href]="mapsLink()" target="_blank" rel="noopener" class="block text-emerald-300 underline break-all font-mono text-xs">
                  {{ mapsLink() }}
                </a>
              </div>
            } @else if (safety.gpsStatus() === 'error') {
              <div class="p-3.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-xs sm:text-sm text-amber-100 flex items-start space-x-2">
                <mat-icon class="text-amber-400 shrink-0 text-base mt-0.5">location_off</mat-icon>
                <span>{{ safety.gpsErrorMessage() }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Warning if no trusted contact is saved -->
        @if (!primaryContact()) {
          <div class="p-4 rounded-xl bg-amber-950/80 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-start space-x-2.5 text-amber-100 text-sm">
              <mat-icon class="text-amber-400 shrink-0 mt-0.5">person_add</mat-icon>
              <span><strong>No trusted contact saved yet.</strong> Add a trusted contact below before sending an SMS or WhatsApp alert.</span>
            </div>
            <button
              type="button"
              (click)="showAddContactForm.set(true)"
              class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shrink-0 transition">
              Add Contact Now
            </button>
          </div>
        } @else if (safety.trustedContacts().length > 1) {
          <div class="max-w-xl mx-auto">
            <label class="block text-xs font-semibold text-slate-300">
              Send SMS / WhatsApp to:
              <select
                [value]="primaryContact()?.id"
                (change)="safety.selectedContactId.set($any($event.target).value)"
                class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-rose-500">
                @for (c of safety.trustedContacts(); track c.id) {
                  <option [value]="c.id">{{ c.name }} ({{ c.phone }})</option>
                }
              </select>
            </label>
          </div>
        }

        <!-- 3 BIG EMERGENCY ACTION BUTTONS -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <!-- 1. Call 10111 -->
          <a
            href="tel:10111"
            class="min-h-16 px-4 py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-base flex items-center justify-center space-x-2.5 shadow-lg transition text-center">
            <mat-icon class="text-2xl">local_police</mat-icon>
            <span>Call 10111</span>
          </a>

          <!-- 2. Send SMS to Trusted Contact -->
          @if (primaryContact(); as contact) {
            <a
              [href]="smsUrl()"
              class="min-h-16 px-4 py-4 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-base flex items-center justify-center space-x-2.5 shadow-lg transition text-center">
              <mat-icon class="text-2xl">sms</mat-icon>
              <span>Send SMS to {{ contact.name }}</span>
            </a>
          } @else {
            <button
              type="button"
              (click)="showAddContactForm.set(true)"
              class="min-h-16 px-4 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center space-x-2 transition text-center">
              <mat-icon class="text-xl text-amber-400">sms</mat-icon>
              <span>Add contact for SMS</span>
            </button>
          }

          <!-- 3. Send WhatsApp to Trusted Contact -->
          @if (primaryContact(); as contact) {
            <a
              [href]="whatsappUrl()"
              target="_blank"
              rel="noopener"
              class="min-h-16 px-4 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-base flex items-center justify-center space-x-2.5 shadow-lg transition text-center">
              <mat-icon class="text-2xl">chat</mat-icon>
              <span>WhatsApp {{ contact.name }}</span>
            </a>
          } @else {
            <button
              type="button"
              (click)="showAddContactForm.set(true)"
              class="min-h-16 px-4 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center space-x-2 transition text-center">
              <mat-icon class="text-xl text-amber-400">chat</mat-icon>
              <span>Add contact for WhatsApp</span>
            </button>
          }
        </div>

        <!-- Honest PWA Message Preview -->
        <div class="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
          <p class="text-slate-300 font-semibold">
            You must tap <strong>Send</strong> inside your SMS or WhatsApp app. SafeHaven cannot send messages silently in the background.
          </p>
          <p class="text-slate-400 font-mono break-words bg-slate-900 p-2.5 rounded-lg border border-slate-800">
            {{ previewMessage() }}
          </p>
          @if (primaryContact() && !primaryContact()!.shareLocationConsent) {
            <p class="text-amber-300">Location sharing is turned OFF for {{ primaryContact()!.name }}. Change this in Trusted Contacts if you want to include the map link.</p>
          }
        </div>

        @if (safety.sosActive()) {
          <div class="flex justify-center">
            <button
              type="button"
              (click)="safety.deactivateSos()"
              class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition">
              Reset SOS Panel
            </button>
          </div>
        }
      </div>

      <!-- Trusted Contacts (Saved locally on this phone) -->
      <div class="bg-slate-900 border border-slate-800 p-5 sm:p-6 rounded-2xl shadow-lg space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-bold text-lg text-white flex items-center space-x-2">
              <mat-icon class="text-rose-400">group</mat-icon>
              <span>Trusted Contacts</span>
            </h2>
            <p class="text-xs text-slate-400">Saved only on this phone. Add someone you trust with a South African number.</p>
          </div>
          <button
            type="button"
            (click)="showAddContactForm.set(!showAddContactForm())"
            class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center space-x-1.5 transition">
            <mat-icon class="text-base">{{ showAddContactForm() ? 'close' : 'person_add' }}</mat-icon>
            <span>{{ showAddContactForm() ? 'Close Form' : 'Add Contact' }}</span>
          </button>
        </div>

        @if (showAddContactForm()) {
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label class="block text-xs font-semibold text-slate-300">
                Name
                <input
                  type="text"
                  [(ngModel)]="newName"
                  placeholder="e.g. Thandi"
                  class="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>
              <label class="block text-xs font-semibold text-slate-300">
                SA Phone Number
                <input
                  type="tel"
                  [(ngModel)]="newPhone"
                  placeholder="e.g. 082 123 4567"
                  class="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>
              <label class="block text-xs font-semibold text-slate-300">
                Who are they? (optional)
                <input
                  type="text"
                  [(ngModel)]="newRelation"
                  placeholder="e.g. Sister, Friend"
                  class="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>
            </div>

            <label class="flex items-start space-x-2.5 text-xs text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                [(ngModel)]="newConsent"
                class="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-900 text-rose-600" />
              <span>Include my Google Maps location link in SMS / WhatsApp messages to this person.</span>
            </label>

            @if (contactFormError()) {
              <p class="text-xs font-semibold text-rose-400">{{ contactFormError() }}</p>
            }

            <button
              type="button"
              (click)="saveContact()"
              class="w-full sm:w-auto px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition">
              Save Trusted Contact
            </button>
          </div>
        }

        @if (safety.trustedContacts().length === 0) {
          <p class="text-sm text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4 text-center">
            No trusted contacts saved yet. Tap <strong>Add Contact</strong> above to save your first number.
          </p>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            @for (contact of safety.trustedContacts(); track contact.id) {
              <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-bold text-sm text-white truncate">{{ contact.name }}</p>
                  <p class="text-xs text-slate-400 truncate">{{ contact.relation }} • {{ contact.phone }}</p>
                </div>
                <div class="flex items-center space-x-2 shrink-0">
                  <a
                    [href]="'tel:' + contact.phone"
                    class="w-10 h-10 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 flex items-center justify-center transition"
                    [title]="'Call ' + contact.name">
                    <mat-icon class="text-base">call</mat-icon>
                  </a>
                  <button
                    type="button"
                    (click)="safety.removeTrustedContact(contact.id)"
                    class="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 flex items-center justify-center transition"
                    [title]="'Remove ' + contact.name">
                    <mat-icon class="text-base">delete_outline</mat-icon>
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Honest Safety Features & Custom Message -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Custom SMS / WhatsApp Message -->
        <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3">
          <div class="flex items-center space-x-2 text-rose-400 font-bold text-sm">
            <mat-icon class="text-base">message</mat-icon>
            <span>Your Emergency Message</span>
          </div>
          <p class="text-xs text-slate-400">Your Google Maps link is added to the end of this message when GPS is available.</p>
          <textarea
            rows="2"
            [(ngModel)]="editableMessage"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-rose-500"></textarea>
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              (click)="saveEmergencyMessage()"
              class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition">
              Save Message
            </button>
            @if (messageSaved()) {
              <span class="text-xs font-semibold text-emerald-400">Saved on this phone</span>
            }
          </div>
        </div>

        <!-- Honest Voice Phrase & Disguise Tips -->
        <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
          <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center space-x-2">
                <mat-icon class="text-rose-400 text-base">mic</mat-icon>
                <span class="font-bold text-sm text-white">Voice Phrase (Optional)</span>
              </div>
              <button
                type="button"
                (click)="safety.toggleVoiceRecognition()"
                class="px-3 py-1.5 rounded-lg text-white font-semibold text-xs transition"
                [class.bg-rose-600]="!safety.voiceRecognitionActive()"
                [class.hover:bg-rose-700]="!safety.voiceRecognitionActive()"
                [class.bg-slate-700]="safety.voiceRecognitionActive()">
                {{ safety.voiceRecognitionActive() ? 'Stop Mic' : 'Start Mic' }}
              </button>
            </div>
            <p class="text-xs text-amber-200 font-semibold">Voice phrase works only while app is open.</p>
            <p class="text-xs text-slate-400">Say "<span class="text-white font-semibold">{{ safety.panicPhrase() }}</span>" to open the SOS panel and get GPS.</p>
            @if (safety.voiceStatusMessage()) {
              <p class="text-xs text-slate-300 bg-slate-900 px-3 py-2 rounded-lg border border-slate-800">{{ safety.voiceStatusMessage() }}</p>
            }
          </div>

          <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <p class="font-bold text-sm text-white">Keep app disguised for safety</p>
              <p class="text-xs text-slate-400 mt-0.5">Use Calculator Disguise Mode if someone checks your phone.</p>
            </div>
            <button
              type="button"
              (click)="safety.toggleDisguise()"
              class="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-xs shrink-0 transition">
              Disguise Now
            </button>
          </div>
        </div>
      </div>

      <!-- South African Helplines Row -->
      <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg">
        <h2 class="font-bold text-sm text-slate-300 mb-3">South Africa 24/7 Helplines</h2>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <a href="tel:10111" class="p-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-center transition">
            <span class="block text-xs text-rose-200">SAPS Police</span>
            <span class="block text-lg font-extrabold text-white">10111</span>
          </a>
          <a href="tel:112" class="p-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-center transition">
            <span class="block text-xs text-rose-200">Emergency (Free)</span>
            <span class="block text-lg font-extrabold text-white">112</span>
          </a>
          <a href="tel:0800428428" class="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-center transition">
            <span class="block text-xs text-slate-300">GBV Command Centre</span>
            <span class="block text-base sm:text-lg font-extrabold text-white">0800 428 428</span>
          </a>
          <a href="tel:116" class="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-center transition">
            <span class="block text-xs text-slate-300">Childline SA</span>
            <span class="block text-lg font-extrabold text-white">116</span>
          </a>
        </div>
      </div>
    </div>
  `,
  styles: ``,
})
export class Sos {
  safety = inject(SafetyService);

  fakeCallState = signal<'off' | 'ringing' | 'connected'>('off');
  showAddContactForm = signal<boolean>(false);
  newName = '';
  newPhone = '';
  newRelation = '';
  newConsent = true;
  contactFormError = signal<string>('');

  editableMessage = this.safety.emergencyMessage();
  messageSaved = signal<boolean>(false);

  primaryContact = computed(() => this.safety.getPrimaryContact());
  mapsLink = computed(() => this.safety.getGoogleMapsLink(this.safety.currentGpsLocation()));
  previewMessage = computed(() =>
    this.safety.buildAlertMessage(this.primaryContact(), this.safety.currentGpsLocation()),
  );
  smsUrl = computed(() => {
    const contact = this.primaryContact();
    return contact ? this.safety.buildSmsUrl(contact, this.safety.currentGpsLocation()) : '#';
  });
  whatsappUrl = computed(() => {
    const contact = this.primaryContact();
    return contact ? this.safety.buildWhatsAppUrl(contact, this.safety.currentGpsLocation()) : '#';
  });

  async onPanicTap() {
    await this.safety.activateSos();
  }

  triggerFakeCall() {
    this.fakeCallState.set('ringing');
  }

  answerFakeCall() {
    this.fakeCallState.set('connected');
  }

  endFakeCall() {
    this.fakeCallState.set('off');
  }

  saveContact() {
    const name = this.newName.trim();
    const phone = this.newPhone.trim();

    if (!name) {
      this.contactFormError.set('Please enter a name.');
      return;
    }
    if (!isValidSaPhone(phone)) {
      this.contactFormError.set('Please enter a valid South African number (e.g. 082 123 4567 or +27 82 123 4567).');
      return;
    }

    this.contactFormError.set('');
    this.safety.addTrustedContact(name, phone, this.newRelation, this.newConsent);
    this.newName = '';
    this.newPhone = '';
    this.newRelation = '';
    this.newConsent = true;
    this.showAddContactForm.set(false);
  }

  saveEmergencyMessage() {
    if (!this.editableMessage.trim()) return;
    this.safety.updateEmergencyMessage(this.editableMessage);
    this.messageSaved.set(true);
    setTimeout(() => this.messageSaved.set(false), 2500);
  }
}
