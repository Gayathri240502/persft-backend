import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
app.enableCors({
  origin: ['http://localhost:3000'], // frontend origin(s)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true, // if you are sending cookies/JWT in headers
});
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      }
    })
  );

  // Configure Swagger API documentation
  const config = new DocumentBuilder()
    .setTitle('PersftAdmin API')
    .setDescription('The administration API for the Persft platform')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
        in: 'header',
      },
      'access-token',
    )
    .addTag('products', 'Product management endpoints')
    .addTag('categories', 'Category management endpoints')
    .addTag('sub-categories', 'Subcategory management endpoints')
    .addTag('menus', 'Menu management endpoints')
    .addTag('attributes', 'Attribute management endpoints')
    .addTag('work-groups', 'Work group management endpoints')
    .addTag('work-tasks', 'Work task management endpoints')
    .addTag('locations', 'Country, state, and city data endpoints')
    .addTag('service-charges', 'Service charges and addons management endpoints')
    .build();
  
  // Create Swagger document
  const document = SwaggerModule.createDocument(app, config);
  
  // Set up the Swagger UI at the /api endpoint (publicly accessible)
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      filter: true,
    },
    customSiteTitle: 'PersftAdmin API Documentation',
  });

  await app.listen(process.env.PORT ?? 3903);
  console.log(`Application is running on: ${await app.getUrl()}`);
  console.log(`API documentation available at: ${await app.getUrl()}/api`);
}
bootstrap();
