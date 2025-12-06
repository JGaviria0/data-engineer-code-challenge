import { Processor, WorkerHost } from '@nestjs/bullmq';
import { IngestionJobPayload } from './entities/ingestion-job-payload.entity';
import { Job } from 'bullmq';
import { configBullMQ } from 'src/config/bullmq';
import { TripRowRaw } from './entities/trip-raw.entity';
import { TripAggregation } from './entities/trip-aggregation.entity';
import * as h3 from 'h3-js';
import { envs } from 'src/config/envs';
import { getISOWeek, getISOWeekYear, startOfISOWeek } from 'date-fns';
import { DatabaseService } from 'src/database/database.service';
import { TripRepository } from 'src/database/trip.repository';

@Processor(
  configBullMQ.ingestionQueue.name,
  configBullMQ.ingestionQueue.options,
)
export class TripProcessor extends WorkerHost {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly tripRepository: TripRepository,
  ) {
    super();
  }

  async process(job: Job<IngestionJobPayload>) {
    try {
      console.log(`Processing job ${job.id} `);
      const { rows, batchIndex, filename, jobId, totalChunks } = job.data;

      const aggregations = rows.map((row) => this.transformRow(row));

      const uniqueWeeksStarts = new Set<Date>(
        aggregations.map((agg) => agg.week_start),
      );
      [...uniqueWeeksStarts].forEach(async (weekStart) => {
        await this.databaseService.ensurePartitionExists(weekStart);
      });

      // await new Promise((resolve) => setTimeout(resolve, 4000));

      await this.tripRepository.upsertBatch(aggregations);

      console.log(
        `Completed batch ${batchIndex + 1}/${totalChunks} for job (${filename}/${jobId})`,
      );

      return {
        jobId,
        batchIndex,
        filename,
        totalChunks,
      };
    } catch (error) {
      console.error(`Error processing job ${job.id}:`, error);
      throw error;
    }
  }

  transformRow(row: TripRowRaw): TripAggregation {
    const [orglat, orglng] = this.parseWKT(row.origin_coord);
    const [deslat, deslng] = this.parseWKT(row.destination_coord);

    return {
      region: row.region,
      h3_origin: h3.latLngToCell(orglat, orglng, envs.h3.resolution),
      h3_destination: h3.latLngToCell(deslat, deslng, envs.h3.resolution),
      hour_of_day: new Date(row.datetime).getHours(),
      week_year: this.getWeekYear(new Date(row.datetime)),
      week_start: this.getWeekStart(new Date(row.datetime)),
      origin_lat: orglat,
      origin_lng: orglng,
      dest_lat: deslat,
      dest_lng: deslng,
      trip_count: 1,
      datetime: new Date(row.datetime),
    };
  }

  private parseWKT(wkt: string): [number, number] {
    const match = wkt.match(/POINT \(([^ ]+) ([^)]+)\)/);
    if (!match)
      throw new Error(
        'Invalid WKT format, expected POINT (lat lng), got: ' + wkt,
      );
    return [parseFloat(match[2]), parseFloat(match[1])];
  }

  getWeekYear(date: Date): string {
    const week = getISOWeek(date);
    const year = getISOWeekYear(date);
    return `${year}-W${week.toString().padStart(2, '0')}`;
  }

  getWeekStart(date: Date): Date {
    const day = date.getUTCDay();
    const daysToMonday = day === 0 ? 6 : day - 1;

    return new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate() - daysToMonday,
      ),
    );
  }
}
