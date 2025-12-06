import { Injectable } from '@nestjs/common';
import { IngestionResponse } from './entities/ingestion-response.entity';
import { parse } from 'csv-parse/sync';
import { TripRowRaw } from './entities/trip-raw.entity';
import { envs } from 'src/config/envs';
import { randomUUID } from 'crypto';
import { configBullMQ } from 'src/config/bullmq';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { IngestionJobPayload } from './entities/ingestion-job-payload.entity';
import { env } from 'process';

@Injectable()
export class IngestionService {
  constructor(
    @InjectQueue(configBullMQ.ingestionQueue.name)
    private readonly ingestionQueue: Queue,
  ) {}

  async create(file: Express.Multer.File): Promise<IngestionResponse> {
    const rows: TripRowRaw[] = parse(file.buffer, {
      columns: true,
      skip_empty_lines: true,
    });

    const CHUNK_SIZE = envs.chunkSize;
    const jobId = randomUUID();
    const chunksData: TripRowRaw[][] = [];

    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      chunksData.push(chunk);
    }

    const jobPromises = chunksData.map((chunkData, index) => {
      this.ingestionQueue.add(
        configBullMQ.ingestionQueue.jobName,
        {
          jobId,
          filename: file.originalname,
          batchIndex: index,
          totalChunks: chunksData.length,
          rows: chunkData,
        } as IngestionJobPayload,
        {
          jobId: `${file.originalname}-${index + 1}/${chunksData.length}-${jobId}`,
        },
      );
    });

    await Promise.all(jobPromises);

    return {
      jobId,
      filename: file.originalname,
      totalRows: rows.length,
      totalChunks: chunksData.length,
      status: 'queued',
    };
  }
}
