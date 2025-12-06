# Mobility API

Trip data processing and visualization system with spatial aggregation using H3 and PostGIS.

## 📋 Architecture

![Architecture Diagram](diagram.png)


## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Git

### 1. Clone the repository

```bash
git clone https://github.com/JGaviria0/data-engineer-code-challenge.git
cd data-engineer-code-challenge
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Or manually create the file with the following content:

```env
# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=secret

# Bull Board (Queue Monitor)
MONITOR_REDIS_USER=admin
MONITOR_REDIS_PASSWORD=admin123
MONITOR_REDIS_PORT=1234

# PostgreSQL
POSTGRES_USER=admin
POSTGRES_PASSWORD=admin123
POSTGRES_DB=mobility
POSTGRES_HOST=db

# Mobility API
MOBILITY_API_PORT=3000
CHUNK_SIZE=300

# Mobility Worker
H3_RESOLUTION=8
SRID=4326
WORKER_REPLICAS=2

# Mobility Client
MOBILITY_CLIENT_PORT=4200
```

### 3. Start the services

```bash
docker-compose up -d --build
```

### 4. Verify everything is running

```bash
docker-compose ps
```

## 🌐 Service Access

| Service | URL | Description |
|---------|-----|-------------|
| **Client** | http://localhost:4200 | Angular web application |
| **API** | http://localhost:3000 | REST API + WebSocket |
| **Bull Board** | http://localhost:1234 | Job queue monitor |
| **PostgreSQL** | localhost:5432 | Database |
| **Redis** | localhost:6379 | Message queue |

## 📦 Services

### mobility-api
REST API built with NestJS that:
- Receives CSV files with trip data
- Splits data into chunks and queues them in Redis
- Exposes endpoints to query the data
- Emits WebSocket events for processing progress

### mobility-worker
Processing worker that:
- Consumes jobs from the Redis queue
- Processes trip data
- Spatially aggregates data using H3
- Stores results in PostgreSQL with PostGIS

### mobility-client
Angular application that:
- Shows real-time processing progress
- Visualizes trip data on a map with **Leaflet**
- Allows filtering by region and bounding box
- Calculates weekly trip averages

## ⚙️ Environment Variables

### Redis
| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_HOST` | `redis` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | - | Redis password |

### PostgreSQL
| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | - | PostgreSQL user |
| `POSTGRES_PASSWORD` | - | PostgreSQL password |
| `POSTGRES_DB` | - | Database name |

### Mobility API
| Variable | Default | Description |
|----------|---------|-------------|
| `MOBILITY_API_PORT` | `3000` | API port |
| `CHUNK_SIZE` | `300` | Chunk size for processing |

### Mobility Worker
| Variable | Default | Description |
|----------|---------|-------------|
| `H3_RESOLUTION` | `8` | H3 resolution for aggregation |
| `SRID` | `4326` | Spatial reference system |
| `WORKER_REPLICAS` | `2` | Number of concurrent workers |

### Mobility Client
| Variable | Default | Description |
|----------|---------|-------------|
| `MOBILITY_CLIENT_PORT` | `4200` | Web client port |

## 🔧 Useful Commands

### Start all services
```bash
docker-compose up -d
```

### Rebuild and start
```bash
docker-compose up -d --build
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f mobility-api
docker-compose logs -f mobility-worker
```

### Scale workers
```bash
# Scale to 4 workers
docker-compose up -d --scale mobility-worker=4
```

### Stop services
```bash
docker-compose down
```

### Stop and remove volumes (⚠️ deletes data)
```bash
docker-compose down -v
```

### Restart a specific service
```bash
docker-compose restart mobility-api
```

## 📊 API Endpoints

### Ingestion
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ingestion/upload` | Upload trip CSV file |

### Trips
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/trips/regions/list` | List available regions |
| `GET` | `/trips/:region` | Get trips by region |
| `POST` | `/trips/weekAverage` | Get weekly trip average |

## 📁 Project Structure

```
postgis/
├── docker-compose.yml
├── .env
├── README.md
├── init-scripts/             # Database init scripts
│   ├── 01_postgis.sql
│   └── init.sql
├── mobility-api/             # REST API (NestJS)
│   ├── Dockerfile
│   ├── package.json
│   └── src/
├── mobility-worker/          # Processing worker (NestJS)
│   ├── Dockerfile
│   ├── package.json
│   └── src/
└── client/                   # Frontend (Angular)
    ├── Dockerfile
    ├── package.json
    └── src/
```
