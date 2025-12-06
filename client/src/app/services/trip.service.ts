import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TripAggregation {
  id: number;
  region: string;
  h3_origin: string;
  h3_destination: string;
  hour_of_day: number;
  week_year: string;
  week_start: string;
  trip_count: number;
  origin_lng: number;
  origin_lat: number;
  dest_lng: number;
  dest_lat: number;
  created_at: string;
}

export interface BoundingBox {
  minLat: number | null;
  minLng: number | null;
  maxLat: number | null;
  maxLng: number | null;
  region: string | null;
}

export interface TripAverage {
  week_year: string;
  total_trips: number;
  aggregation_groups: number;
  weekly_average: number;
}

@Injectable({
  providedIn: 'root',
})
export class TripService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getTripsByRegion(region: string): Observable<TripAggregation[]> {
    return this.http.get<TripAggregation[]>(`${this.apiUrl}/trips/${encodeURIComponent(region)}`);
  }

  getTripAverage(boundingBox: BoundingBox): Observable<TripAverage[]> {
    return this.http.post<TripAverage[]>(`${this.apiUrl}/trips/weekAverage`, boundingBox);
  }

  getRegions(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/trips/regions/list`);
  }
}
