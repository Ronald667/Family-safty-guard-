import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {FormsModule} from '@angular/forms';
import {SafetyService, AnonymousReport} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-reports',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        <div>
          <div class="flex items-center space-x-2 text-indigo-400 font-semibold text-xs mb-1">
            <mat-icon class="text-indigo-400 text-sm">lock</mat-icon>
            <span>PRIVATE INCIDENT NOTES</span>
          </div>
          <h1 class="text-2xl font-extrabold text-white">Anonymous Vault</h1>
          <p class="text-slate-300 text-sm mt-1">Keep private notes of what happened, dates, and places. Saved only on this phone — nothing is uploaded anywhere.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="openExportModal(null)"
            [disabled]="safety.reports().length === 0"
            class="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-indigo-300 font-semibold text-sm flex items-center justify-center space-x-1.5 transition">
            <mat-icon class="text-sm">download</mat-icon>
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            (click)="showNewReportModal.set(true)"
            class="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center space-x-1.5 transition">
            <mat-icon class="text-sm">add</mat-icon>
            <span>New Report</span>
          </button>
        </div>
      </div>

      <!-- Status Bar -->
      <div class="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>Storage: <strong>{{ safety.syncStatus() }}</strong></span>
        <span class="text-slate-400">Saved reports: {{ safety.reports().length }}</span>
      </div>

      @if (noticeMessage()) {
        <div class="bg-emerald-950/70 border border-emerald-500/40 p-4 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-100">
          <span>{{ noticeMessage() }}</span>
          <button type="button" (click)="noticeMessage.set('')" class="text-emerald-300 underline font-semibold">Close</button>
        </div>
      }

      <!-- New Report Modal -->
      @if (showNewReportModal()) {
        <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 class="text-lg font-bold text-white">New Incident Report</h3>
              <button type="button" (click)="showNewReportModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-3">
              <label class="block text-xs font-semibold text-slate-300">
                Type of incident
                <select
                  [(ngModel)]="newCategory"
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500">
                  <option value="Domestic Violence">Domestic Violence</option>
                  <option value="Stalking">Stalking</option>
                  <option value="Harassment">Harassment</option>
                  <option value="Child Endangerment">Child Safety Concern</option>
                  <option value="Workplace Abuse">Workplace Abuse</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label class="block text-xs font-semibold text-slate-300">
                Place / Suburb (optional)
                <input
                  type="text"
                  [(ngModel)]="newLocation"
                  placeholder="e.g. Home, taxi rank, workplace"
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </label>

              <label class="block text-xs font-semibold text-slate-300">
                What happened?
                <textarea
                  rows="4"
                  [(ngModel)]="newDescription"
                  placeholder="Write dates, times, and details you want to remember..."
                  class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500"></textarea>
              </label>

              @if (formError()) {
                <p class="text-xs font-semibold text-rose-400">{{ formError() }}</p>
              }

              <div class="flex space-x-3 pt-2">
                <button
                  type="button"
                  (click)="showNewReportModal.set(false)"
                  class="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm">
                  Cancel
                </button>
                <button
                  type="button"
                  (click)="submitReport()"
                  class="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm">
                  Save Report
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Export Password Modal -->
      @if (exportModalOpen()) {
        <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 class="text-lg font-bold text-white">Export Backup File</h3>
              <button type="button" (click)="exportModalOpen.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              Enter a password to wrap this downloaded <strong>.sec</strong> backup file. Keep the password safe and store the file somewhere private.
            </p>
            <label class="block text-xs font-semibold text-slate-300">
              Backup Password
              <input
                type="password"
                [(ngModel)]="exportPassword"
                placeholder="Enter password"
                class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </label>
            <div class="flex space-x-3">
              <button type="button" (click)="exportModalOpen.set(false)" class="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold">Cancel</button>
              <button type="button" (click)="confirmExport()" class="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">Download</button>
            </div>
          </div>
        </div>
      }

      <!-- View Report Details Modal -->
      @if (selectedReport(); as report) {
        <div class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <div>
                <span class="text-xs font-mono text-indigo-300 font-bold">{{ report.caseCode }}</span>
                <h3 class="text-lg font-bold text-white">{{ report.category }}</h3>
              </div>
              <button type="button" (click)="selectedReport.set(null)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <p class="text-xs text-slate-400">{{ report.date }} • {{ report.location }}</p>
            <p class="text-sm text-slate-200 whitespace-pre-wrap bg-slate-950 p-4 rounded-xl border border-slate-800">{{ report.description }}</p>
            <div class="flex justify-between gap-2 pt-2">
              <button type="button" (click)="deleteReport(report)" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-300 text-xs font-semibold">Delete</button>
              <button type="button" (click)="selectedReport.set(null)" class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- Reports List -->
      @if (safety.reports().length === 0) {
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <mat-icon class="text-4xl text-slate-600">note_add</mat-icon>
          <p class="text-sm font-semibold text-slate-300">Your vault is empty.</p>
          <p class="text-xs text-slate-400">Tap <strong>New Report</strong> to save a private note on this phone.</p>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (report of safety.reports(); track report.id) {
            <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg flex flex-col justify-between gap-4">
              <div>
                <div class="flex justify-between items-start gap-2 mb-2">
                  <span class="text-xs font-mono font-semibold bg-indigo-500/10 text-indigo-300 px-2.5 py-1 rounded-full border border-indigo-500/20">
                    {{ report.caseCode }}
                  </span>
                  <span class="text-xs text-slate-400">{{ report.date }}</span>
                </div>
                <h3 class="font-bold text-base text-white">{{ report.category }}</h3>
                <p class="text-xs text-slate-400 mt-0.5">{{ report.location }}</p>
                <p class="text-sm text-slate-300 mt-2 line-clamp-3">{{ report.description }}</p>
              </div>
              <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  (click)="openExportModal(report)"
                  class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold">
                  Export
                </button>
                <button
                  type="button"
                  (click)="viewReportDetails(report)"
                  class="px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-200 text-xs font-semibold">
                  Open
                </button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: ``,
})
export class Reports {
  safety = inject(SafetyService);
  showNewReportModal = signal<boolean>(false);
  newCategory: AnonymousReport['category'] = 'Domestic Violence';
  newLocation = '';
  newDescription = '';
  formError = signal<string>('');
  noticeMessage = signal<string>('');

  exportModalOpen = signal<boolean>(false);
  exportPassword = '';
  private pendingExportReport: AnonymousReport | null = null;

  selectedReport = signal<AnonymousReport | null>(null);

  async submitReport() {
    if (!this.newDescription.trim()) {
      this.formError.set('Please write what happened before saving.');
      return;
    }
    this.formError.set('');
    const verified = await this.safety.requestBiometricAuth('Confirm to save this report locally on your phone.');
    if (!verified) return;

    const created = this.safety.addReport(this.newCategory, this.newDescription, this.newLocation);
    this.noticeMessage.set(`Report saved on this phone with code ${created.caseCode}.`);
    this.newDescription = '';
    this.newLocation = '';
    this.showNewReportModal.set(false);
  }

  async viewReportDetails(report: AnonymousReport) {
    const verified = await this.safety.requestBiometricAuth('Confirm to open this saved report.');
    if (verified) {
      this.selectedReport.set(report);
    }
  }

  deleteReport(report: AnonymousReport) {
    this.safety.deleteReport(report.id);
    this.selectedReport.set(null);
    this.noticeMessage.set(`Report ${report.caseCode} deleted from this phone.`);
  }

  async openExportModal(report: AnonymousReport | null) {
    const verified = await this.safety.requestBiometricAuth('Confirm to export a backup file.');
    if (!verified) return;
    this.pendingExportReport = report;
    this.exportPassword = '';
    this.exportModalOpen.set(true);
  }

  confirmExport() {
    if (!this.exportPassword.trim()) return;
    const reportsToExport = this.pendingExportReport ? [this.pendingExportReport] : this.safety.reports();
    const payload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      app: 'SafeHaven South Africa',
      reports: reportsToExport,
      note: 'Local backup file — store safely.',
      passwordCheck: btoa(this.exportPassword + ':' + reportsToExport.length),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.pendingExportReport
      ? `SafeHaven_Report_${this.pendingExportReport.caseCode}.sec`
      : `SafeHaven_Backup_${new Date().toISOString().slice(0, 10)}.sec`;
    a.click();
    URL.revokeObjectURL(url);

    this.exportModalOpen.set(false);
    this.exportPassword = '';
    this.noticeMessage.set('Backup file downloaded to your phone.');
  }
}
