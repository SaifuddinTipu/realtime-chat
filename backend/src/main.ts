import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.CLIENT_URL });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Real-time Chat API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, swaggerConfig));

  const httpServer = app.getHttpServer();
  await app.init();

  const io = (app as any).get ? undefined : undefined;

  const redisHost = process.env.REDIS_HOST ?? 'localhost';
  const redisPort = parseInt(process.env.REDIS_PORT ?? '6379');
  const pubClient = new Redis({ host: redisHost, port: redisPort });
  const subClient = pubClient.duplicate();

  const { IoAdapter } = await import('@nestjs/platform-socket.io');
  const adapter = createAdapter(pubClient, subClient);

  class RedisIoAdapter extends IoAdapter {
    createIOServer(port: number, options?: any) {
      const server = super.createIOServer(port, options);
      server.adapter(adapter);
      return server;
    }
  }

  app.useWebSocketAdapter(new RedisIoAdapter(app));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
