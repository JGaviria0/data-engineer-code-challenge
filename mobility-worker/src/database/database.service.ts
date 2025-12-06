import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import format from 'pg-format';

@Injectable()
export class DatabaseService {
  private existingPartitions = new Set<string>();

  constructor(
    @Inject('DATABASE_POOL')
    private pool: Pool,
  ) {}

  async ensurePartitionExists(weekStart: Date) {
    const partitionName = this.getPartitionName(weekStart);

    if (this.existingPartitions.has(partitionName)) {
      return;
    }
    const { start, end } = this.getMonthRange(weekStart);

    const query = format(
      'CREATE TABLE IF NOT EXISTS %I PARTITION OF trip_aggregations FOR VALUES FROM (%L) TO (%L);',
      partitionName,
      start,
      end,
    );

    try {
      await this.pool.query(query);
    } catch (error: any) {
      // 42P07 = relation already exists - ignore this error
      if (error.code !== '42P07') {
        throw error;
      }
    }
    this.existingPartitions.add(partitionName);
  }

  private getPartitionName(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `trip_agg_${year}_${month}`;
  }

  private getMonthRange(date: Date): { start: string; end: string } {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
    };
  }
}
