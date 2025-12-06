import { Module } from '@nestjs/common';
import { StatusService } from './status.service';
import { StatusGateway } from './status.gateway';
import { BullModule } from '@nestjs/bullmq';
import { configBullMQ } from 'src/config/bullmq';

@Module({
  providers: [StatusGateway, StatusService],
  imports: [
    BullModule.registerQueue({
      name: configBullMQ.ingestionQueue.name,
    }),
  ],
})
export class StatusModule {}
