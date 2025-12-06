import { Component, OnInit, OnDestroy, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { SocketService, JobProgress } from '../../services/socket.service';
import { TripService, TripAggregation, TripAverage } from '../../services/trip.service';
import { Subscription } from 'rxjs';
import { L } from '../../../leaflet-setup';

interface JobState {
  jobId: string;
  completedChunks: number;
  totalChunks: number;
  percentage: number;
}

export interface BoundingBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
  region: string | null;
}

@Component({
  selector: 'app-job-progress',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './job-progress.component.html',
  styleUrl: './job-progress.component.css',
})
export class JobProgressComponent implements OnInit, OnDestroy, AfterViewInit {
  jobs: Map<string, JobState> = new Map();
  private subscription: Subscription | null = null;

  private map!: L.Map;
  private drawnItems!: L.FeatureGroup;
  private markersLayer!: L.LayerGroup;
  boundingBox: BoundingBox | null = null;

  // Region search
  regions: string[] = [];
  selectedRegion: string = '';
  isLoading: boolean = false;
  tripCount: number = 0;

  weekAverage: number | null = null;

  constructor(
    private socketService: SocketService,
    private tripService: TripService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadRegions();

    this.subscription = this.socketService.getJobProgress().subscribe((data: JobProgress) => {
      const percentage = Math.round((data.completedChunks / data.totalChunks) * 100);

      this.jobs.set(data.jobId, {
        jobId: data.jobId,
        completedChunks: data.completedChunks,
        totalChunks: data.totalChunks,
        percentage,
      });

      this.cdr.detectChanges();
    });
  }

  ngAfterViewInit(): void {
    this.initMap();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    if (this.map) {
      this.map.remove();
    }
  }

  getJobs(): JobState[] {
    return Array.from(this.jobs.values());
  }

  loadRegions(): void {
    this.tripService.getRegions().subscribe({
      next: (regions) => {
        this.regions = regions;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading regions:', error);
      },
    });
  }

  loadTripsByRegion(): void {
    if (!this.selectedRegion) {
      return;
    }

    this.isLoading = true;
    this.tripService.getTripsByRegion(this.selectedRegion).subscribe({
      next: (trips) => {
        this.drawTripsOnMap(trips);
        this.tripCount = trips.length;
        this.isLoading = false;

        const boundingBoxSelected = {
          minLng: null,
          minLat: null,
          maxLng: null,
          maxLat: null,
          region: this.selectedRegion,
        };

        this.tripService.getTripAverage(boundingBoxSelected).subscribe((trips: TripAverage[]) => {
          this.weekAverage =
            trips.length > 0
              ? trips.reduce((sum: number, trip: TripAverage) => sum + trip.total_trips, 0) /
                trips.length
              : 0;
          this.cdr.detectChanges();
        });
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading trips:', error);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  clearMarkers(): void {
    if (this.markersLayer) {
      this.markersLayer.clearLayers();
      this.tripCount = 0;
      this.cdr.detectChanges();
    }
  }

  private drawTripsOnMap(trips: TripAggregation[]): void {
    this.markersLayer.clearLayers();
    this.drawnItems.clearLayers();

    if (trips.length === 0) {
      return;
    }

    const bounds: L.LatLngBounds = L.latLngBounds([]);

    const allMarkerPairs: { origin: L.CircleMarker; dest: L.CircleMarker }[] = [];

    trips.forEach((trip) => {
      const originMarker = L.circleMarker([trip.origin_lat, trip.origin_lng], {
        radius: 6,
        fillColor: '#4CAF50',
        color: '#2E7D32',
        weight: 1,
        opacity: 1,
        fillOpacity: 0.8,
      });
      originMarker.bindPopup(
        `
        <strong>Origin</strong><br>
        Region: ${trip.region}<br>
        Week: ${trip.week_year}<br>
        Trips: ${trip.trip_count}
      `,
        { autoClose: false, closeOnClick: false }
      );
      this.markersLayer.addLayer(originMarker);

      const destMarker = L.circleMarker([trip.dest_lat, trip.dest_lng], {
        radius: 6,
        fillColor: '#F44336',
        color: '#C62828',
        weight: 1,
        opacity: 1,
        fillOpacity: 0.8,
      });
      destMarker.bindPopup(
        `
        <strong>Destination</strong><br>
        Region: ${trip.region}<br>
        Week: ${trip.week_year}<br>
        Trips: ${trip.trip_count}
      `,
        { autoClose: false, closeOnClick: false }
      );
      this.markersLayer.addLayer(destMarker);

      allMarkerPairs.push({ origin: originMarker, dest: destMarker });

      const openPairPopups = () => {
        allMarkerPairs.forEach((pair) => {
          pair.origin.closePopup();
          pair.dest.closePopup();
        });
        originMarker.openPopup();
        destMarker.openPopup();
      };

      originMarker.on('click', openPairPopups);
      destMarker.on('click', openPairPopups);

      bounds.extend([trip.origin_lat, trip.origin_lng]);
      bounds.extend([trip.dest_lat, trip.dest_lng]);
    });

    if (bounds.isValid()) {
      this.map.fitBounds(bounds, { padding: [50, 50] });
    }
  }

  private initMap(): void {
    this.map = L.map('map').setView([20, 0], 2);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(this.map);

    this.drawnItems = new L.FeatureGroup();
    this.map.addLayer(this.drawnItems);

    this.markersLayer = L.layerGroup();
    this.map.addLayer(this.markersLayer);

    const drawControl = new L.Control.Draw({
      position: 'topright',
      draw: {
        polygon: false,
        polyline: false,
        circle: false,
        circlemarker: false,
        marker: false,
        rectangle: {
          shapeOptions: {
            color: '#4CAF50',
            weight: 2,
            fillOpacity: 0.2,
          },
          showArea: false,
        },
      },
      edit: {
        featureGroup: this.drawnItems,
        remove: true,
      },
    });
    this.map.addControl(drawControl);

    this.map.on(L.Draw.Event.CREATED, (event: any) => {
      const layer = event.layer;

      this.drawnItems.clearLayers();

      if (layer.setStyle) {
        layer.setStyle({ interactive: false });
      }

      this.drawnItems.addLayer(layer);

      this.updateBoundingBox(layer);
    });

    // Handle edit event
    this.map.on(L.Draw.Event.EDITED, (event: any) => {
      const layers = event.layers;
      layers.eachLayer((layer: any) => {
        this.updateBoundingBox(layer);
      });
    });

    // Handle delete event
    this.map.on(L.Draw.Event.DELETED, () => {
      this.boundingBox = null;
      this.cdr.detectChanges();
    });
  }

  private updateBoundingBox(layer: L.Rectangle): void {
    const bounds = layer.getBounds();
    this.boundingBox = {
      minLng: bounds.getWest(),
      minLat: bounds.getSouth(),
      maxLng: bounds.getEast(),
      maxLat: bounds.getNorth(),
      region: null,
    };
    this.tripService.getTripAverage(this.boundingBox).subscribe((trips: TripAverage[]) => {
      this.weekAverage =
        trips.length > 0
          ? trips.reduce((sum: number, trip: TripAverage) => sum + trip.total_trips, 0) /
            trips.length
          : 0;
      this.cdr.detectChanges();
    });
    this.cdr.detectChanges();
  }
}
