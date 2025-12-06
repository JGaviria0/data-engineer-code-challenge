import 'dotenv/config';
import * as joi from 'joi';

interface EnvVars {
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_PASSWORD: string;
  H3_RESOLUTION: number;
  DATABASE_URL: string;
  SRID: number;
}

const EnvVarsSchema = joi
  .object<EnvVars>({
    REDIS_HOST: joi.string().required(),
    REDIS_PORT: joi.number().required(),
    REDIS_PASSWORD: joi.string().required(),
    H3_RESOLUTION: joi.number().default(8),
    DATABASE_URL: joi.string().required(),
    SRID: joi.number().default(4326),
  })
  .unknown(true);

const { error, value } = EnvVarsSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const envVars: EnvVars = value;

export const envs = {
  redis: {
    host: envVars.REDIS_HOST,
    port: envVars.REDIS_PORT,
    password: envVars.REDIS_PASSWORD,
  },
  h3: {
    resolution: envVars.H3_RESOLUTION,
  },
  database: {
    url: envVars.DATABASE_URL,
  },
  srid: envVars.SRID,
};
