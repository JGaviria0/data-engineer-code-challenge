import { Module } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { IngestionController } from './ingestion.controller';
import { configBullMQ } from 'src/config/bullmq';
import { BullModule } from '@nestjs/bullmq';

@Module({
  controllers: [IngestionController],
  providers: [IngestionService],
  imports: [
    BullModule.registerQueue({
      name: configBullMQ.ingestionQueue.name,
    }),
  ],
})
export class IngestionModule {}
