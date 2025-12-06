export interface IngestionResponse {
  jobId: string;
  filename: string;
  totalRows: number;
  totalChunks: number;
  status: 'queued';
}
