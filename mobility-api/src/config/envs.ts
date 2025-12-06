import 'dotenv/config';
import * as joi from 'joi';

interface EnvVars {
  PORT: number;
  CHUNK_SIZE: number;
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_PASSWORD: string;
  DATABASE_URL: string;
}

const EnvVarsSchema = joi
  .object<EnvVars>({
    PORT: joi.number().default(3000).required(),
    CHUNK_SIZE: joi.number().default(300).required(),
    REDIS_HOST: joi.string().required(),
    REDIS_PORT: joi.number().required(),
    REDIS_PASSWORD: joi.string().required(),
    DATABASE_URL: joi.string().required(),
  })
  .unknown(true);

const { error, value } = EnvVarsSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const envVars: EnvVars = value;

export const envs = {
  port: envVars.PORT,
  chunkSize: envVars.CHUNK_SIZE,
  redis: {
    host: envVars.REDIS_HOST,
    port: envVars.REDIS_PORT,
    password: envVars.REDIS_PASSWORD,
  },
  database: {
    url: envVars.DATABASE_URL,
  },
};
