import {ChangeDetectionStrategy, Component, inject, signal, computed, ElementRef, ViewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {FormsModule} from '@angular/forms';
import {SafetyService} from '../services/safety.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-resources',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        <div>
          <div class="flex items-center space-x-2 text-emerald-400 font-semibold text-xs mb-1">
            <mat-icon class="text-emerald-400 text-sm">verified</mat-icon>
            <span>SOUTH AFRICA 24/7 HELPLINES</span>
          </div>
          <h1 class="text-2xl font-extrabold text-white">South African Helplines</h1>
          <p class="text-slate-300 text-sm mt-1">Only official national South African numbers. Tap any number to call from your cellphone.</p>
        </div>
        <input
          type="text"
          [(ngModel)]="searchQuery"
          placeholder="Search SA helplines..."
          class="bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-emerald-500 w-full md:w-60" />
      </div>

      <!-- Filter Buttons -->
      <div class="flex flex-wrap gap-2">
        @for (cat of categories; track cat) {
          <button
            type="button"
            (click)="selectedCategory.set(cat)"
            class="px-4 py-2 rounded-xl text-xs font-bold transition border"
            [class.bg-emerald-600]="selectedCategory() === cat"
            [class.text-white]="selectedCategory() === cat"
            [class.border-emerald-500]="selectedCategory() === cat"
            [class.bg-slate-900]="selectedCategory() !== cat"
            [class.text-slate-300]="selectedCategory() !== cat"
            [class.border-slate-800]="selectedCategory() !== cat">
            {{ cat }}
          </button>
        }
      </div>

      <!-- SA Helplines Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        @for (res of filteredResources(); track res.id) {
          <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg flex flex-col justify-between gap-4">
            <div>
              <div class="flex justify-between items-start gap-2 mb-2">
                <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  {{ res.category }}
                </span>
                @if (res.available247) {
                  <span class="text-xs bg-slate-800 text-slate-200 px-2.5 py-1 rounded-full font-semibold">
                    24/7
                  </span>
                }
              </div>

              <h2 class="font-bold text-lg text-white">{{ res.name }}</h2>
              <p class="text-sm text-slate-300 mt-1 leading-relaxed">{{ res.description }}</p>
              @if (res.note) {
                <p class="text-xs text-emerald-300 font-semibold mt-2">{{ res.note }}</p>
              }
            </div>

            <div class="flex items-center gap-2 pt-3 border-t border-slate-800">
              <a
                [href]="'tel:' + res.phone.replaceAll(' ', '')"
                class="flex-1 min-h-12 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center space-x-2 transition">
                <mat-icon class="text-base">call</mat-icon>
                <span>Call {{ res.phone }}</span>
              </a>
              <a
                [href]="res.website"
                target="_blank"
                rel="noopener"
                class="min-h-12 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center transition"
                title="Open official website">
                <mat-icon class="text-base">open_in_new</mat-icon>
              </a>
            </div>
          </div>
        }
      </div>

      <!-- Low-Data Optional Map Section (Only loads map tiles when user asks) -->
      <div class="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-base text-white flex items-center space-x-2">
              <mat-icon class="text-emerald-400 text-base">map</mat-icon>
              <span>Your Location Map (Low-Data Mode)</span>
            </h3>
            <p class="text-xs text-slate-400 mt-0.5">
              Map tiles use mobile data, so the map only loads when you tap the button below.
            </p>
          </div>
          <button
            type="button"
            (click)="loadMapWithGps()"
            class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-bold text-xs flex items-center justify-center space-x-1.5 shrink-0 transition">
            <mat-icon class="text-sm">my_location</mat-icon>
            <span>{{ mapLoaded() ? 'Update My GPS' : 'Load Map & Find My Location' }}</span>
          </button>
        </div>

        @if (mapError()) {
          <p class="text-xs text-amber-300 bg-amber-950/60 border border-amber-500/30 rounded-xl p-3">{{ mapError() }}</p>
        }

        <div [class.hidden]="!mapLoaded()">
          <div #mapContainer class="w-full h-72 rounded-xl overflow-hidden z-10 border border-slate-800"></div>
          @if (mapsLink()) {
            <a [href]="mapsLink()" target="_blank" rel="noopener" class="inline-flex items-center space-x-1 text-xs text-emerald-300 underline mt-2">
              <mat-icon class="text-sm">open_in_new</mat-icon>
              <span>Open my location in Google Maps</span>
            </a>
          }
        </div>
      </div>
    </div>
  `,
  styles: ``,
})
export class Resources {
  safety = inject(SafetyService);
  searchQuery = signal<string>('');
  selectedCategory = signal<string>('All');
  mapLoaded = signal<boolean>(false);
  mapError = signal<string>('');

  @ViewChild('mapContainer', {static: false}) mapContainer!: ElementRef;
  private map: {remove: () => void; setView: (coords: [number, number], zoom: number) => unknown} | null = null;

  categories = ['All', 'Police', 'Emergency', 'Hotline', 'Child Protection'];

  mapsLink = computed(() => this.safety.getGoogleMapsLink(this.safety.currentGpsLocation()));

  filteredResources = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    return this.safety.resources().filter((r) => {
      const matchesCat = cat === 'All' || r.category === cat;
      const matchesQ =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  });

  async loadMapWithGps() {
    if (typeof window === 'undefined') return;
    this.mapError.set('');
    this.mapLoaded.set(true);

    const loc = await this.safety.requestCurrentLocation();
    // Default centre of South Africa if GPS is denied/unavailable — no fake US coords or fake shelter pins
    const lat = loc ? loc.lat : -28.4793;
    const lng = loc ? loc.lng : 24.6727;
    const zoom = loc ? 14 : 5;

    if (!loc && this.safety.gpsErrorMessage()) {
      this.mapError.set(this.safety.gpsErrorMessage());
    }

    setTimeout(async () => {
      if (!this.mapContainer) return;
      try {
        const L = await import('leaflet');
        if (this.map) {
          this.map.remove();
          this.map = null;
        }
        const mapInstance = L.map(this.mapContainer.nativeElement).setView([lat, lng], zoom);
        this.map = mapInstance;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '© OpenStreetMap',
        }).addTo(mapInstance);

        if (loc) {
          L.marker([loc.lat, loc.lng])
            .addTo(mapInstance)
            .bindPopup('<b>Your GPS Location</b>')
            .openPopup();
        }
      } catch {
        this.mapError.set('Could not load map tiles. You may be offline or have low data. Phone calls still work.');
      }
    }, 50);
  }
}
