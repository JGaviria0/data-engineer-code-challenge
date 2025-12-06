export interface TripAggregation {
  region: string;
  h3_origin: string;
  h3_destination: string;
  hour_of_day: number;
  week_year: string;
  week_start: Date;
  origin_lat: number;
  origin_lng: number;
  dest_lat: number;
  dest_lng: number;
  trip_count: number;
  datetime: Date;
}
