import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';
import { configureApp } from './setup.js';

const env = loadEnv();
const app = await NestFactory.create(AppModule);
configureApp(app, env);
await app.listen(env.PORT, '0.0.0.0');
Logger.log(`API on http://localhost:${env.PORT}/api/v1/health · docs http://localhost:${env.PORT}/api/docs`, 'Bootstrap');
