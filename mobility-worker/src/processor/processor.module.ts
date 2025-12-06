import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TripProcessor } from './trip.processor';
import { DatabaseModule } from '../database/database.module';
import { configBullMQ } from 'src/config/bullmq';

@Module({
  imports: [
    BullModule.registerQueue({
      name: configBullMQ.ingestionQueue.name,
    }),
    DatabaseModule,
  ],
  providers: [TripProcessor],
})
export class ProcessorModule {}
