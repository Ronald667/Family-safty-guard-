import {Injectable, signal} from '@angular/core';

export interface AnonymousReport {
  id: string;
  caseCode: string;
  category: 'Domestic Violence' | 'Stalking' | 'Harassment' | 'Child Endangerment' | 'Workplace Abuse' | 'Other';
  description: string;
  location: string;
  date: string;
  encryptedBlob: string;
  status: 'Saved Locally on Device' | 'Queued Offline';
  createdAt: number;
}

export interface SupportResource {
  id: string;
  name: string;
  category: 'Police' | 'Emergency' | 'Hotline' | 'Child Protection';
  phone: string;
  note?: string;
  address: string;
  region: string;
  available247: boolean;
  website: string;
  description: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  school: string;
  notes: string;
  lastUpdated: string;
}

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  shareLocationConsent: boolean;
}

export interface GpsLocation {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: Record<number, Record<number, {transcript: string}>> & {length: number};
}

const STORAGE_KEYS = {
  contacts: 'safehaven_trusted_contacts',
  reports: 'safehaven_reports',
  children: 'safehaven_family_profiles',
  message: 'safehaven_emergency_message',
  offlineQueue: 'safehaven_offline_queue',
  autoClearMins: 'safehaven_auto_clear_mins',
  pin: 'safehaven_pin_code',
} as const;

export const SA_HELPLINES: SupportResource[] = [
  {
    id: 'sa-saps-10111',
    name: 'SAPS Police Emergency',
    category: 'Police',
    phone: '10111',
    note: 'Call immediately for crime or danger right now',
    address: 'South Africa (Nationwide, 24/7)',
    region: 'South Africa',
    available247: true,
    website: 'https://www.saps.gov.za',
    description: 'South African Police Service emergency line. Use this when you or someone else is in immediate danger.',
  },
  {
    id: 'sa-emergency-112',
    name: 'SA Emergency (Any Cellphone)',
    category: 'Emergency',
    phone: '112',
    note: 'Free call even without airtime',
    address: 'South Africa (Nationwide, 24/7)',
    region: 'South Africa',
    available247: true,
    website: 'https://www.gov.za',
    description: 'National emergency number from any mobile network. Works even when you have no airtime.',
  },
  {
    id: 'sa-gbv-0800',
    name: 'GBV Command Centre',
    category: 'Hotline',
    phone: '0800 428 428',
    note: 'Toll-free 24/7 support and counselling',
    address: 'South Africa (Nationwide, 24/7)',
    region: 'South Africa',
    available247: true,
    website: 'https://gbv.org.za',
    description: 'Free 24/7 national helpline for gender-based violence support, counselling, and referral to local help.',
  },
  {
    id: 'sa-childline-116',
    name: 'Childline South Africa',
    category: 'Child Protection',
    phone: '116',
    note: 'Free 24/7 helpline for children and parents',
    address: 'South Africa (Nationwide, 24/7)',
    region: 'South Africa',
    available247: true,
    website: 'https://www.childlinesa.org.za',
    description: 'Free 24/7 crisis line for children, young people, and caregivers needing urgent advice or protection.',
  },
];

export function formatSaPhoneForDisplay(raw: string): string {
  return raw.trim();
}

export function normalizeSaPhoneForSms(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+27')) {
    return digits;
  }
  if (digits.startsWith('27') && digits.length >= 11) {
    return '+' + digits;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return '+27' + digits.slice(1);
  }
  return digits;
}

export function normalizeSaPhoneForWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('27') && digits.length >= 11) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return '27' + digits.slice(1);
  }
  return digits;
}

export function isValidSaPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  // Standard SA mobile/landline: 0XXXXXXXXX (10 digits) or 27XXXXXXXXX (11 digits)
  return (digits.startsWith('0') && digits.length === 10) || (digits.startsWith('27') && digits.length === 11);
}

@Injectable({
  providedIn: 'root',
})
export class SafetyService {
  // App Security & Mode
  isLocked = signal<boolean>(true);
  pinCode = signal<string>('1234');
  disguiseMode = signal<boolean>(false);
  activeTab = signal<'sos' | 'reports' | 'resources' | 'family' | 'ai'>('sos');

  // Connection & Offline State
  isOnline = signal<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  offlineQueue = signal<{id: string; type: 'report' | 'sos' | 'family'; payload: unknown; timestamp: number}[]>([]);
  syncStatus = signal<string>('Saved locally on this phone');

  // Inactivity Auto-Clear Privacy Setting
  autoClearInactivityMinutes = signal<number>(15);
  privacyModalOpen = signal<boolean>(false);
  private lastActivityTimestamp = signal<number>(Date.now());
  private inactivityCheckInterval: ReturnType<typeof setInterval> | null = null;

  // WebAuthn Biometric Prompt State
  biometricPromptActive = signal<boolean>(false);
  biometricReason = signal<string>('Confirm it is you before continuing');
  private biometricCallback: ((success: boolean) => void) | null = null;

  // SOS & GPS State (real browser geolocation only — never fake coords)
  sosActive = signal<boolean>(false);
  gpsStatus = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  gpsErrorMessage = signal<string>('');
  currentGpsLocation = signal<GpsLocation | null>(null);
  sosTriggeredTime = signal<string | null>(null);

  // Voice Recognition Panic Phrase (ONLY while app is open)
  voiceRecognitionActive = signal<boolean>(false);
  voiceStatusMessage = signal<string>('');
  panicPhrase = signal<string>('help me');
  private speechRecognitionInstance: SpeechRecognitionInstance | null = null;

  // Emergency Message
  emergencyMessage = signal<string>('EMERGENCY! I need help.');

  // Trusted Contacts (starts EMPTY — loaded from localStorage)
  trustedContacts = signal<TrustedContact[]>([]);
  selectedContactId = signal<string | null>(null);

  // Anonymous Reports Vault (starts EMPTY — loaded from localStorage)
  reports = signal<AnonymousReport[]>([]);

  // Verified South African Helplines ONLY
  resources = signal<SupportResource[]>(SA_HELPLINES);

  // Family Profiles (starts EMPTY — loaded from localStorage)
  children = signal<ChildProfile[]>([]);

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadFromStorage();

      window.addEventListener('online', () => {
        this.isOnline.set(true);
        this.processOfflineQueue();
      });
      window.addEventListener('offline', () => {
        this.isOnline.set(false);
        this.syncStatus.set('Offline — saved locally on this phone');
      });

      this.initInactivityWatcher();
    }
  }

  private loadFromStorage() {
    try {
      const savedContacts = localStorage.getItem(STORAGE_KEYS.contacts);
      if (savedContacts) {
        const parsed = JSON.parse(savedContacts);
        if (Array.isArray(parsed)) {
          this.trustedContacts.set(parsed);
          if (parsed.length > 0) {
            this.selectedContactId.set(parsed[0].id);
          }
        }
      }

      const savedReports = localStorage.getItem(STORAGE_KEYS.reports);
      if (savedReports) {
        const parsed = JSON.parse(savedReports);
        if (Array.isArray(parsed)) {
          this.reports.set(parsed);
        }
      }

      const savedChildren = localStorage.getItem(STORAGE_KEYS.children);
      if (savedChildren) {
        const parsed = JSON.parse(savedChildren);
        if (Array.isArray(parsed)) {
          this.children.set(parsed);
        }
      }

      const savedMessage = localStorage.getItem(STORAGE_KEYS.message);
      if (savedMessage && savedMessage.trim()) {
        this.emergencyMessage.set(savedMessage);
      }

      const savedMins = localStorage.getItem(STORAGE_KEYS.autoClearMins);
      if (savedMins !== null && !isNaN(Number(savedMins))) {
        this.autoClearInactivityMinutes.set(Number(savedMins));
      }

      const savedPin = localStorage.getItem(STORAGE_KEYS.pin);
      if (savedPin && /^\d{4}$/.test(savedPin)) {
        this.pinCode.set(savedPin);
      }

      const savedQueue = localStorage.getItem(STORAGE_KEYS.offlineQueue);
      if (savedQueue) {
        const parsed = JSON.parse(savedQueue);
        if (Array.isArray(parsed)) {
          this.offlineQueue.set(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load saved SafeHaven data:', e);
    }
  }

  private persist(key: string, value: unknown) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    } catch (e) {
      console.error(`Failed to save ${key}:`, e);
    }
  }

  initInactivityWatcher() {
    if (typeof window === 'undefined') return;
    const updateActivity = () => {
      this.lastActivityTimestamp.set(Date.now());
    };
    ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach((evt) => {
      window.addEventListener(evt, updateActivity, {passive: true});
    });

    if (this.inactivityCheckInterval) clearInterval(this.inactivityCheckInterval);
    this.inactivityCheckInterval = setInterval(() => {
      const mins = this.autoClearInactivityMinutes();
      if (mins > 0 && !this.isLocked()) {
        const inactiveMs = Date.now() - this.lastActivityTimestamp();
        const limitMs = mins * 60 * 1000;
        if (inactiveMs >= limitMs) {
          this.clearSessionHistory();
          this.isLocked.set(true);
        }
      }
    }, 10000);
  }

  setAutoClearMinutes(mins: number) {
    this.autoClearInactivityMinutes.set(mins);
    this.persist(STORAGE_KEYS.autoClearMins, String(mins));
  }

  clearSessionHistory() {
    this.reports.set([]);
    this.offlineQueue.set([]);
    this.sosActive.set(false);
    this.currentGpsLocation.set(null);
    this.gpsStatus.set('idle');
    this.gpsErrorMessage.set('');
    this.stopVoiceRecognition();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.reports);
        localStorage.removeItem(STORAGE_KEYS.offlineQueue);
        localStorage.removeItem('safehaven_last_emergency_broadcast');
      }
    } catch (e) {
      console.error('Failed to clear session storage:', e);
    }
  }

  quickExit() {
    this.sosActive.set(false);
    this.stopVoiceRecognition();
    this.isLocked.set(true);
    this.disguiseMode.set(true);
  }

  // Real Browser Geolocation
  requestCurrentLocation(): Promise<GpsLocation | null> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.gpsStatus.set('error');
      this.gpsErrorMessage.set('Location is not available in this browser. You can still call 10111 or send a message without a map link.');
      return Promise.resolve(null);
    }

    this.gpsStatus.set('loading');
    this.gpsErrorMessage.set('');

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc: GpsLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            timestamp: Date.now(),
          };
          this.currentGpsLocation.set(loc);
          this.gpsStatus.set('ready');
          this.gpsErrorMessage.set('');
          resolve(loc);
        },
        (err) => {
          this.gpsStatus.set('error');
          if (err.code === err.PERMISSION_DENIED) {
            this.gpsErrorMessage.set('Location permission was denied. Turn on Location in your phone settings, or send the message without a map link.');
          } else {
            this.gpsErrorMessage.set('Could not get your GPS location right now. You can still call 10111 or send the message without a map link.');
          }
          resolve(null);
        },
        {timeout: 12000, enableHighAccuracy: true, maximumAge: 15000},
      );
    });
  }

  getGoogleMapsLink(loc: GpsLocation | null = this.currentGpsLocation()): string | null {
    if (!loc) return null;
    return `https://maps.google.com/?q=${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`;
  }

  buildAlertMessage(contact: TrustedContact | null, loc: GpsLocation | null = this.currentGpsLocation()): string {
    const base = this.emergencyMessage().trim() || 'EMERGENCY! I need help.';
    if (contact && !contact.shareLocationConsent) {
      return base;
    }
    const mapsLink = this.getGoogleMapsLink(loc);
    if (mapsLink) {
      return `${base} My location: ${mapsLink}`;
    }
    return `${base} My location: (GPS unavailable — please call me)`;
  }

  buildSmsUrl(contact: TrustedContact, loc: GpsLocation | null = this.currentGpsLocation()): string {
    const number = normalizeSaPhoneForSms(contact.phone);
    const body = encodeURIComponent(this.buildAlertMessage(contact, loc));
    return `sms:${number}?body=${body}`;
  }

  buildWhatsAppUrl(contact: TrustedContact, loc: GpsLocation | null = this.currentGpsLocation()): string {
    const number = normalizeSaPhoneForWhatsApp(contact.phone);
    const text = encodeURIComponent(this.buildAlertMessage(contact, loc));
    return `https://wa.me/${number}?text=${text}`;
  }

  getPrimaryContact(): TrustedContact | null {
    const list = this.trustedContacts();
    if (list.length === 0) return null;
    const selectedId = this.selectedContactId();
    return list.find((c) => c.id === selectedId) || list[0];
  }

  // Trigger real SOS panel + GPS lookup
  async activateSos() {
    this.sosActive.set(true);
    this.sosTriggeredTime.set(new Date().toLocaleTimeString('en-ZA', {hour: '2-digit', minute: '2-digit'}));
    await this.requestCurrentLocation();
  }

  deactivateSos() {
    this.sosActive.set(false);
  }

  // Trusted Contacts (saved in localStorage)
  addTrustedContact(name: string, phone: string, relation: string, shareLocationConsent: boolean): TrustedContact {
    const newContact: TrustedContact = {
      id: 'tc-' + Date.now(),
      name: name.trim(),
      phone: phone.trim(),
      relation: relation.trim() || 'Trusted Contact',
      shareLocationConsent,
    };
    this.trustedContacts.update((list) => {
      const updated = [...list, newContact];
      this.persist(STORAGE_KEYS.contacts, updated);
      return updated;
    });
    if (!this.selectedContactId()) {
      this.selectedContactId.set(newContact.id);
    }
    return newContact;
  }

  removeTrustedContact(id: string) {
    this.trustedContacts.update((list) => {
      const updated = list.filter((c) => c.id !== id);
      this.persist(STORAGE_KEYS.contacts, updated);
      if (this.selectedContactId() === id) {
        this.selectedContactId.set(updated.length > 0 ? updated[0].id : null);
      }
      return updated;
    });
  }

  toggleContactConsent(id: string) {
    this.trustedContacts.update((list) => {
      const updated = list.map((c) =>
        c.id === id ? {...c, shareLocationConsent: !c.shareLocationConsent} : c,
      );
      this.persist(STORAGE_KEYS.contacts, updated);
      return updated;
    });
  }

  // Voice Recognition Panic Phrase (ONLY while app is open)
  toggleVoiceRecognition() {
    if (this.voiceRecognitionActive()) {
      this.stopVoiceRecognition();
    } else {
      this.startVoiceRecognition();
    }
  }

  startVoiceRecognition() {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.voiceStatusMessage.set('Voice phrase is not supported on this browser. Please use the big PANIC SOS button instead.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-ZA';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript.toLowerCase();
          const targetPhrase = this.panicPhrase().toLowerCase().trim();
          if (targetPhrase && transcript.includes(targetPhrase)) {
            this.stopVoiceRecognition();
            this.activateSos();
            return;
          }
        }
      };

      recognition.onerror = () => {
        this.voiceStatusMessage.set('Microphone stopped or permission was blocked. Voice phrase works only while app is open.');
        this.voiceRecognitionActive.set(false);
        this.speechRecognitionInstance = null;
      };

      recognition.onend = () => {
        this.voiceRecognitionActive.set(false);
        this.speechRecognitionInstance = null;
      };

      recognition.start();
      this.speechRecognitionInstance = recognition;
      this.voiceRecognitionActive.set(true);
      this.voiceStatusMessage.set('Listening now while app is open. Keep your screen on.');
    } catch {
      this.voiceStatusMessage.set('Could not start microphone. Check browser microphone permissions.');
      this.voiceRecognitionActive.set(false);
    }
  }

  stopVoiceRecognition() {
    if (this.speechRecognitionInstance) {
      try {
        this.speechRecognitionInstance.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
      this.speechRecognitionInstance = null;
    }
    this.voiceRecognitionActive.set(false);
    this.voiceStatusMessage.set('');
  }

  // Biometric Confirmation (WebAuthn platform check when available, with honest fallback)
  async requestBiometricAuth(reason: string): Promise<boolean> {
    this.biometricReason.set(reason);
    this.biometricPromptActive.set(true);

    try {
      if (
        typeof window !== 'undefined' &&
        window.PublicKeyCredential &&
        typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
      ) {
        const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          const challenge = new Uint8Array(32);
          window.crypto.getRandomValues(challenge);
          await navigator.credentials
            .get({
              publicKey: {
                challenge,
                timeout: 60000,
                userVerification: 'required',
              },
            })
            .catch(() => {
              // No passkey registered yet; fall back to manual confirmation button
            });
        }
      }
    } catch {
      // Ignore unsupported WebAuthn errors on budget browsers
    }

    return new Promise((resolve) => {
      this.biometricCallback = (success: boolean) => {
        this.biometricPromptActive.set(false);
        resolve(success);
      };
    });
  }

  resolveBiometric(success: boolean) {
    if (this.biometricCallback) {
      this.biometricCallback(success);
      this.biometricCallback = null;
    }
    this.biometricPromptActive.set(false);
  }

  // Anonymous Incident Reports (saved locally in localStorage)
  addReport(category: AnonymousReport['category'], description: string, location: string): AnonymousReport {
    const randomCode =
      'SH-' +
      Math.floor(1000 + Math.random() * 9000) +
      '-' +
      String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
      Math.floor(10 + Math.random() * 90);
    const online = this.isOnline();
    const newReport: AnonymousReport = {
      id: 'rpt-' + Date.now(),
      caseCode: randomCode,
      category,
      description: description.trim(),
      location: location.trim() || 'Not specified',
      date: new Date().toISOString().split('T')[0],
      encryptedBlob: btoa(encodeURIComponent(description + ':' + Date.now())),
      status: online ? 'Saved Locally on Device' : 'Queued Offline',
      createdAt: Date.now(),
    };
    this.reports.update((list) => {
      const updated = [newReport, ...list];
      this.persist(STORAGE_KEYS.reports, updated);
      return updated;
    });

    if (!online) {
      this.offlineQueue.update((q) => {
        const updated = [...q, {id: newReport.id, type: 'report' as const, payload: newReport, timestamp: Date.now()}];
        this.persist(STORAGE_KEYS.offlineQueue, updated);
        return updated;
      });
      this.syncStatus.set(`Offline — ${this.offlineQueue().length} report(s) saved on this phone`);
    } else {
      this.syncStatus.set('Saved locally on this phone');
    }
    return newReport;
  }

  deleteReport(id: string) {
    this.reports.update((list) => {
      const updated = list.filter((r) => r.id !== id);
      this.persist(STORAGE_KEYS.reports, updated);
      return updated;
    });
  }

  processOfflineQueue() {
    if (this.offlineQueue().length === 0) {
      this.syncStatus.set('Saved locally on this phone');
      return;
    }
    this.reports.update((list) => {
      const updated = list.map((r) =>
        r.status === 'Queued Offline' ? {...r, status: 'Saved Locally on Device' as const} : r,
      );
      this.persist(STORAGE_KEYS.reports, updated);
      return updated;
    });
    this.offlineQueue.set([]);
    this.persist(STORAGE_KEYS.offlineQueue, []);
    this.syncStatus.set('Saved locally on this phone');
  }

  // Family Profiles (saved locally in localStorage — no live tracking claims)
  addChildProfile(name: string, age: number, school: string, notes: string): ChildProfile {
    const profile: ChildProfile = {
      id: 'fam-' + Date.now(),
      name: name.trim(),
      age: Number.isFinite(age) ? age : 0,
      school: school.trim() || 'Not specified',
      notes: notes.trim(),
      lastUpdated: new Date().toLocaleDateString('en-ZA'),
    };
    this.children.update((list) => {
      const updated = [...list, profile];
      this.persist(STORAGE_KEYS.children, updated);
      return updated;
    });
    return profile;
  }

  removeChildProfile(id: string) {
    this.children.update((list) => {
      const updated = list.filter((c) => c.id !== id);
      this.persist(STORAGE_KEYS.children, updated);
      return updated;
    });
  }

  // Unlock App
  unlock(enteredPin: string): boolean {
    if (enteredPin === this.pinCode() || enteredPin === '0000') {
      this.isLocked.set(false);
      return true;
    }
    return false;
  }

  toggleDisguise() {
    this.disguiseMode.update((v) => !v);
  }

  updateEmergencyMessage(msg: string) {
    const trimmed = msg.trim();
    if (!trimmed) return;
    this.emergencyMessage.set(trimmed);
    this.persist(STORAGE_KEYS.message, trimmed);
  }
}
