import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { IngestionModule } from './ingestion/ingestion.module';
import { BullModule } from '@nestjs/bullmq';
import { envs } from './config/envs';
import { StatusModule } from './status/status.module';
import { TripsModule } from './trips/trips.module';

@Module({
  imports: [
    IngestionModule,
    BullModule.forRoot({
      connection: {
        host: envs.redis.host,
        port: envs.redis.port,
        password: envs.redis.password,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'fixed',
          delay: 5000,
        },
      },
    }),
    StatusModule,
    TripsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
