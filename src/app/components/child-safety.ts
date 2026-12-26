import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {FormsModule} from '@angular/forms';
import {SafetyService, TrustedContact, isValidSaPhone} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-child-safety',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-white">Trusted Contacts & Family Notes</h1>
          <p class="text-slate-300 text-sm mt-1">Save people you trust with South African phone numbers. Everything stays only on this phone.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="showAddContactModal.set(true)"
            class="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center space-x-1.5 transition">
            <mat-icon class="text-base">person_add</mat-icon>
            <span>Add Contact</span>
          </button>
          <button
            type="button"
            (click)="showAddFamilyModal.set(true)"
            class="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center space-x-1.5 transition">
            <mat-icon class="text-base text-indigo-300">child_care</mat-icon>
            <span>Add Family Note</span>
          </button>
        </div>
      </div>

      <!-- Honest Reminder -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
        <strong>Note:</strong> SafeHaven cannot send SMS or WhatsApp silently, and cannot track other people's phones. When you tap SMS or WhatsApp, your app opens with the message ready — you must tap <strong>Send</strong>.
      </div>

      <!-- Add Contact Modal -->
      @if (showAddContactModal()) {
        <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 class="text-lg font-bold text-white flex items-center space-x-2">
                <mat-icon class="text-rose-500">person_add</mat-icon>
                <span>Add Trusted Contact</span>
              </h3>
              <button type="button" (click)="showAddContactModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-3">
              <label class="block text-xs font-semibold text-slate-300">
                Name
                <input
                  type="text"
                  [(ngModel)]="newContactName"
                  placeholder="e.g. Thandi"
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>

              <label class="block text-xs font-semibold text-slate-300">
                South African Number
                <input
                  type="tel"
                  [(ngModel)]="newContactPhone"
                  placeholder="e.g. 082 123 4567"
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>

              <label class="block text-xs font-semibold text-slate-300">
                Who are they? (optional)
                <input
                  type="text"
                  [(ngModel)]="newContactRelation"
                  placeholder="e.g. Sister, Neighbour, Friend"
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-rose-500" />
              </label>

              <label class="flex items-start space-x-2.5 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  [(ngModel)]="newContactConsent"
                  class="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-600" />
                <span>
                  <span class="font-bold text-white block mb-0.5">Share my GPS link with this person</span>
                  Include my Google Maps location link in SMS / WhatsApp emergency messages to this contact.
                </span>
              </label>

              @if (formError()) {
                <p class="text-xs font-semibold text-rose-400">{{ formError() }}</p>
              }

              <div class="flex space-x-3 pt-2">
                <button type="button" (click)="showAddContactModal.set(false)" class="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold">Cancel</button>
                <button type="button" (click)="saveTrustedContact()" class="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold">Save Contact</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Add Family Profile Modal -->
      @if (showAddFamilyModal()) {
        <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 class="text-lg font-bold text-white">Add Family Member Note</h3>
              <button type="button" (click)="showAddFamilyModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <p class="text-xs text-slate-400">Keep school and emergency details handy on this phone. This does not track any device.</p>
            <div class="space-y-3">
              <label class="block text-xs font-semibold text-slate-300">
                Name
                <input type="text" [(ngModel)]="newChildName" placeholder="Child or family member name" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </label>
              <label class="block text-xs font-semibold text-slate-300">
                Age
                <input type="number" [(ngModel)]="newChildAge" min="0" max="120" placeholder="e.g. 8" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </label>
              <label class="block text-xs font-semibold text-slate-300">
                School / Crèche / Work
                <input type="text" [(ngModel)]="newChildSchool" placeholder="Where they usually are" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </label>
              <label class="block text-xs font-semibold text-slate-300">
                Important Notes (optional)
                <textarea rows="2" [(ngModel)]="newChildNotes" placeholder="Allergies, pickup person, etc." class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500"></textarea>
              </label>
              <div class="flex space-x-3 pt-2">
                <button type="button" (click)="showAddFamilyModal.set(false)" class="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold">Cancel</button>
                <button type="button" (click)="saveFamilyProfile()" class="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold">Save Note</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Saved Trusted Contacts List -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-white flex items-center space-x-2">
            <mat-icon class="text-rose-400">contact_emergency</mat-icon>
            <span>Saved Trusted Contacts</span>
          </h2>
          <span class="text-xs bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-slate-300 font-semibold">
            {{ safety.trustedContacts().length }} saved
          </span>
        </div>

        @if (safety.trustedContacts().length === 0) {
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
            <mat-icon class="text-4xl text-slate-600">group_add</mat-icon>
            <p class="text-sm text-slate-300 font-semibold">No trusted contacts saved yet.</p>
            <p class="text-xs text-slate-400">Add a family member or friend with a South African number (like 082 123 4567).</p>
            <button
              type="button"
              (click)="showAddContactModal.set(true)"
              class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition">
              Add First Contact
            </button>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (contact of safety.trustedContacts(); track contact.id) {
              <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
                <div class="flex justify-between items-start gap-2">
                  <div>
                    <h3 class="font-bold text-base text-white">{{ contact.name }}</h3>
                    <p class="text-xs text-slate-400">{{ contact.relation }}</p>
                    <p class="text-sm font-mono text-slate-200 mt-1">{{ contact.phone }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="removeContact(contact)"
                    class="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    [title]="'Remove ' + contact.name">
                    <mat-icon class="text-base">delete_outline</mat-icon>
                  </button>
                </div>

                <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold" [class.text-emerald-300]="contact.shareLocationConsent" [class.text-slate-400]="!contact.shareLocationConsent">
                    {{ contact.shareLocationConsent ? 'GPS link included in alerts' : 'GPS link turned OFF' }}
                  </span>
                  <button
                    type="button"
                    (click)="toggleConsent(contact)"
                    class="px-3 py-1.5 rounded-lg text-xs font-bold border transition"
                    [class.bg-emerald-600]="contact.shareLocationConsent"
                    [class.border-emerald-500]="contact.shareLocationConsent"
                    [class.text-white]="contact.shareLocationConsent"
                    [class.bg-slate-800]="!contact.shareLocationConsent"
                    [class.border-slate-700]="!contact.shareLocationConsent"
                    [class.text-slate-300]="!contact.shareLocationConsent">
                    {{ contact.shareLocationConsent ? 'Turn Off' : 'Turn On' }}
                  </button>
                </div>

                <div class="grid grid-cols-3 gap-2 pt-1">
                  <a
                    [href]="'tel:' + contact.phone"
                    class="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center space-x-1 transition">
                    <mat-icon class="text-sm">call</mat-icon>
                    <span>Call</span>
                  </a>
                  <a
                    [href]="safety.buildSmsUrl(contact)"
                    class="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center space-x-1 transition">
                    <mat-icon class="text-sm">sms</mat-icon>
                    <span>SMS</span>
                  </a>
                  <a
                    [href]="safety.buildWhatsAppUrl(contact)"
                    target="_blank"
                    rel="noopener"
                    class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-1 transition">
                    <mat-icon class="text-sm">chat</mat-icon>
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Optional Family Notes Section (Starts Empty, No Fake Kids) -->
      @if (safety.children().length > 0) {
        <div class="space-y-3 pt-4 border-t border-slate-800">
          <h2 class="text-lg font-bold text-white flex items-center space-x-2">
            <mat-icon class="text-indigo-400">child_care</mat-icon>
            <span>Family Safety Notes</span>
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (child of safety.children(); track child.id) {
              <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-2">
                <div class="flex justify-between items-start gap-2">
                  <div>
                    <h3 class="font-bold text-base text-white">{{ child.name }} (Age {{ child.age }})</h3>
                    <p class="text-xs text-slate-400">{{ child.school }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="safety.removeChildProfile(child.id)"
                    class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    title="Remove note">
                    <mat-icon class="text-base">delete_outline</mat-icon>
                  </button>
                </div>
                @if (child.notes) {
                  <p class="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800">{{ child.notes }}</p>
                }
                <p class="text-[11px] text-slate-500">Saved on this phone ({{ child.lastUpdated }})</p>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: ``,
})
export class ChildSafety {
  safety = inject(SafetyService);

  showAddContactModal = signal<boolean>(false);
  newContactName = '';
  newContactPhone = '';
  newContactRelation = '';
  newContactConsent = true;
  formError = signal<string>('');

  showAddFamilyModal = signal<boolean>(false);
  newChildName = '';
  newChildAge = '';
  newChildSchool = '';
  newChildNotes = '';

  async saveTrustedContact() {
    const name = this.newContactName.trim();
    const phone = this.newContactPhone.trim();

    if (!name) {
      this.formError.set('Please enter a name.');
      return;
    }
    if (!isValidSaPhone(phone)) {
      this.formError.set('Please enter a valid South African number (e.g. 082 123 4567 or +27 82 123 4567).');
      return;
    }

    this.formError.set('');
    const verified = await this.safety.requestBiometricAuth('Confirm to save this trusted contact on your phone.');
    if (!verified) return;

    this.safety.addTrustedContact(name, phone, this.newContactRelation, this.newContactConsent);
    this.newContactName = '';
    this.newContactPhone = '';
    this.newContactRelation = '';
    this.newContactConsent = true;
    this.showAddContactModal.set(false);
  }

  async removeContact(contact: TrustedContact) {
    const verified = await this.safety.requestBiometricAuth(`Confirm to remove ${contact.name} from your trusted contacts.`);
    if (verified) {
      this.safety.removeTrustedContact(contact.id);
    }
  }

  async toggleConsent(contact: TrustedContact) {
    const verified = await this.safety.requestBiometricAuth(`Confirm to change GPS sharing for ${contact.name}.`);
    if (verified) {
      this.safety.toggleContactConsent(contact.id);
    }
  }

  saveFamilyProfile() {
    if (!this.newChildName.trim()) return;
    this.safety.addChildProfile(
      this.newChildName,
      Number(this.newChildAge) || 0,
      this.newChildSchool,
      this.newChildNotes,
    );
    this.newChildName = '';
    this.newChildAge = '';
    this.newChildSchool = '';
    this.newChildNotes = '';
    this.showAddFamilyModal.set(false);
  }
}
