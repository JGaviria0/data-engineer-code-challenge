import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { BoundingBox } from './entities/bounding-box.entity';
import { BoundingBoxDTO } from './dto/boundig-box.dto';

@Injectable()
export class TripsService {
  constructor(
    @Inject('DATABASE_POOL')
    private pool: Pool,
  ) {}

  async findTripsByRegion(region: string) {
    const result = await this.pool.query(
      ` SELECT 
          id,
          region,
          h3_origin,
          h3_destination,
          hour_of_day,
          week_year,
          week_start,
          trip_count,
          ST_X(origin_point) as origin_lng,
          ST_Y(origin_point) as origin_lat,
          ST_X(destination_point) as dest_lng,
          ST_Y(destination_point) as dest_lat,
          created_at
        FROM trip_aggregations
        WHERE region = $1
        ORDER BY created_at DESC
        lIMIT 100
        `,
      [region],
    );

    return result.rows;
  }

  async findTripsByBoundingBox(boundingBox: BoundingBoxDTO) {
    const result = await this.pool.query(
      ` SELECT 
          id,
          region,
          h3_origin,
          h3_destination,
          hour_of_day,
          week_year,
          week_start,
          trip_count,
          ST_X(origin_point) as origin_lng,
          ST_Y(origin_point) as origin_lat,
          ST_X(destination_point) as dest_lng,
          ST_Y(destination_point) as dest_lat,
          created_at
        FROM trip_aggregations
        WHERE (
          origin_point && ST_MakeEnvelope($2, $3, $4, $5, 4326)
          OR destination_point && ST_MakeEnvelope($2, $3, $4, $5, 4326)
        )
        ORDER BY created_at DESC
        LIMIT 100
        `,
      [
        boundingBox.region || null,
        boundingBox.minLng,
        boundingBox.minLat,
        boundingBox.maxLng,
        boundingBox.maxLat,
      ],
    );

    return result.rows;
  }

  async findWeekAverageTrips(boundingBox: BoundingBoxDTO) {
    if (
      !boundingBox.maxLat &&
      !boundingBox.minLat &&
      !boundingBox.maxLng &&
      !boundingBox.minLng &&
      !boundingBox.region
    ) {
      throw new HttpException(
        'At least one bounding box coordinate or region must be provided',
        HttpStatus.BAD_REQUEST,
      );
    }

    const bboxCoords = [
      boundingBox.minLng,
      boundingBox.minLat,
      boundingBox.maxLng,
      boundingBox.maxLat,
    ];
    const providedCoords = bboxCoords.filter((coord) => coord != null);

    if (providedCoords.length > 0 && providedCoords.length < 4) {
      throw new HttpException(
        'All bounding box coordinates (minLng, minLat, maxLng, maxLat) must be provided together',
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.pool.query(
      ` SELECT 
          week_year,
          SUM(trip_count)::int as total_trips,
          COUNT(*)::int as aggregation_groups,
          ROUND(AVG(trip_count)::numeric, 2)::float as weekly_average
        FROM trip_aggregations
        WHERE ($1::text IS NULL OR region = $1)
          AND ($2::float IS NULL OR (
            origin_point && ST_MakeEnvelope($2, $3, $4, $5, 4326)
            OR destination_point && ST_MakeEnvelope($2, $3, $4, $5, 4326)
          ))
        GROUP BY week_year
        ORDER BY week_year
      `,
      [
        boundingBox?.region || null,
        boundingBox?.minLng || null,
        boundingBox?.minLat || null,
        boundingBox?.maxLng || null,
        boundingBox?.maxLat || null,
      ],
    );

    return result.rows;
  }

  async getDistinctRegions() {
    const result = await this.pool.query(
      ` SELECT DISTINCT region
        FROM trip_aggregations
        ORDER BY region
      `,
    );

    return result.rows.map((row) => row.region);
  }
}
