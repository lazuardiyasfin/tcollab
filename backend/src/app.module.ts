import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';;
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { DrizzleExceptionFilter } from './common/filters/drizzle-exceptions.filter.js';
import { ServeStaticModule } from '@nestjs/serve-static';
import { env } from './config/env.js';
import { resolve } from 'node:path';

@Module({
  imports: [
    DrizzleModule.forRoot({
      drizzle,
      connection: env.DATABASE_URL,
    }),
    AuthModule,
    UsersModule,
    ServeStaticModule.forRoot({
      rootPath: resolve(env.UPLOAD_DIR, 'avatars'),
      serveRoot: '/uploads/avatars',
      serveStaticOptions: {
        index: false,
        fallthrough: false,
      },
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: DrizzleExceptionFilter,
    }
  ],
})
export class AppModule { }
