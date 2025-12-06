import { TripRowRaw } from './trip-raw.entity';

export interface IngestionJobPayload {
  jobId: string;
  filename: string;
  batchIndex: number;
  totalChunks: number;
  rows: TripRowRaw[];
}
