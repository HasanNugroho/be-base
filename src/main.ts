import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationException } from './common/exceptions/validation.exception';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: false,
    }),
    {
      rawBody: true,
      bodyParser: true,
    }
  );

  // ----------------------------------------
  // ----------- API Versioning -------------
  // ----------------------------------------
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });


  // ----------------------------------------
  // ----------- CORS Configuration ---------
  // ----------------------------------------
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // ----------------------------------------
  // ----------- Global Pipes ---------------
  // ----------------------------------------
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => new ValidationException(errors),
    }),
  );

  // ----------------------------------------
  // ----------- Global Filters & Interceptors ----------
  // ----------------------------------------
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  // ----------------------------------------
  // ----------- Swagger / OpenAPI ----------
  // ----------------------------------------
  const config = new DocumentBuilder()
    .setTitle('Laundry Super App API')
    .setDescription('REST API for the Laundry Super App')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  app.setGlobalPrefix('api');

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);



  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
  
  Logger.log(`🚀 Application is running on: http://localhost:${port}/api/v1`);
  Logger.log(`📚 Swagger documentation on: http://localhost:${port}/api/docs`);
}
bootstrap();
