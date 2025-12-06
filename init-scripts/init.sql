CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS trip_aggregations (
    id BIGSERIAL,
    region VARCHAR(100) NOT NULL,
    h3_origin VARCHAR(15) NOT NULL,
    h3_destination VARCHAR(15) NOT NULL,
    hour_of_day SMALLINT NOT NULL CHECK (hour_of_day BETWEEN 0 AND 23),
    week_year VARCHAR(15) NOT NULL,
    week_start DATE NOT NULL,
    trip_count INTEGER DEFAULT 1,
    origin_point GEOMETRY(Point, 4326) NOT NULL,
    destination_point GEOMETRY(Point, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    
    PRIMARY KEY (id, week_start),
    CONSTRAINT unique_aggregation UNIQUE (
        region, h3_origin, h3_destination, hour_of_day, week_year, week_start
    )
) PARTITION BY RANGE (week_start);

CREATE INDEX IF NOT EXISTS idx_origin_gist ON trip_aggregations USING GIST (origin_point);
CREATE INDEX IF NOT EXISTS idx_destination_gist ON trip_aggregations USING GIST (destination_point);
CREATE INDEX IF NOT EXISTS idx_region ON trip_aggregations (region);
CREATE INDEX IF NOT EXISTS idx_region_week ON trip_aggregations (region, week_year);