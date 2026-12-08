import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

let appPromise: Promise<RequestHandler> | undefined;

function createHandler(): Promise<RequestHandler> {
  return (async () => {
    const app = await NestFactory.create(AppModule, new ExpressAdapter(), { logger: ['error', 'warn'] });
    await app.init();
    return app.getHttpAdapter().getInstance() as RequestHandler;
  })();
}

/** Điểm vào cho Vercel (serverless). Trang tĩnh trong public/ do Vercel phục vụ, không đi qua hàm này. */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  appPromise ??= createHandler();
  (await appPromise)(req, res);
}
