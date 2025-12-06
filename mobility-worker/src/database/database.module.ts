import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { Pool } from 'pg';
import { envs } from 'src/config/envs';
import { TripRepository } from './trip.repository';

const databasePoolFactory = {
  provide: 'DATABASE_POOL',
  useFactory: () => {
    return new Pool({
      connectionString: envs.database.url,
    });
  },
};

@Module({
  providers: [DatabaseService, databasePoolFactory, TripRepository],
  exports: [DatabaseService, TripRepository],
})
export class DatabaseModule {}
