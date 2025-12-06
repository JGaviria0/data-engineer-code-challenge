import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { envs } from 'src/config/envs';

const databasePoolFactory = {
  provide: 'DATABASE_POOL',
  useFactory: () => {
    return new Pool({
      connectionString: envs.database.url,
    });
  },
};

@Module({
  providers: [databasePoolFactory],
  exports: ['DATABASE_POOL'],
})
export class DatabaseModule {}
