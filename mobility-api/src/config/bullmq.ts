import { NestWorkerOptions } from '@nestjs/bullmq/dist/interfaces/worker-options.interface';

type BullMQConfig = Record<
  string,
  {
    name: string;
    jobName: string;
    options: NestWorkerOptions;
  }
>;

export const configBullMQ: BullMQConfig = {
  ingestionQueue: {
    name: 'ingestion',
    jobName: 'ingestion-job',
    options: {
      removeOnComplete: {
        count: 50,
      },
      removeOnFail: {
        count: 250,
      },
      concurrency: 1,
      runRetryDelay: 2000,
    },
  },
};
