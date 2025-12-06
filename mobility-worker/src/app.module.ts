import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { envs } from './config/envs';
import { DatabaseModule } from './database/database.module';
import { ProcessorModule } from './processor/processor.module';

@Module({
  imports: [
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
    DatabaseModule,
    ProcessorModule,
  ],
})
export class AppModule {}
