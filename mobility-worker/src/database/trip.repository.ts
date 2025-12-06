import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { envs } from 'src/config/envs';
import { TripAggregation } from 'src/processor/entities/trip-aggregation.entity';

@Injectable()
export class TripRepository {
  constructor(
    @Inject('DATABASE_POOL')
    private pool: Pool,
  ) {}

  async upsertBatch(trips: TripAggregation[]): Promise<void> {
    if (trips.length === 0) return;

    const values = trips
      .map((_, i) => {
        const offset = i * 11;
        return `(
        $${offset + 1}, 
        $${offset + 2}, 
        $${offset + 3}, 
        $${offset + 4},
        $${offset + 5}, 
        $${offset + 6}, 
        $${offset + 7},
        ST_SetSRID(ST_MakePoint($${offset + 8}, $${offset + 9}), ${envs.srid}),
        ST_SetSRID(ST_MakePoint($${offset + 10}, $${offset + 11}), ${envs.srid})
      )`;
      })
      .join(',');

    const params = trips.flatMap((t) => [
      t.region,
      t.h3_origin,
      t.h3_destination,
      t.hour_of_day,
      t.week_year,
      t.week_start,
      t.trip_count,
      t.origin_lng,
      t.origin_lat,
      t.dest_lng,
      t.dest_lat,
    ]);

    await this.pool.query(
      `
      INSERT INTO trip_aggregations (
        region, 
        h3_origin, 
        h3_destination, 
        hour_of_day,
        week_year, 
        week_start, 
        trip_count,
        origin_point, 
        destination_point
      ) VALUES ${values}
        ON CONFLICT (
        region, 
        h3_origin, 
        h3_destination, 
        hour_of_day, 
        week_year,
        week_start
      )
      DO UPDATE 
      SET trip_count = trip_aggregations.trip_count + EXCLUDED.trip_count
      `,
      params,
    );
  }
}
