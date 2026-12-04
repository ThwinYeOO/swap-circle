import { randomBytes } from 'node:crypto';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../database/prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TwilioVerificationService } from './twilio-verification.service';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const configuredSecret = config.get<string>('JWT_SECRET');
        const production = config.get<string>('NODE_ENV') === 'production';

        if (configuredSecret && configuredSecret.length < 32) {
          throw new Error('JWT_SECRET must contain at least 32 characters.');
        }
        if (production && !configuredSecret) {
          throw new Error('JWT_SECRET must be configured in production.');
        }

        return {
          secret: configuredSecret ?? randomBytes(32).toString('hex'),
          signOptions: { expiresIn: '15m' },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, TwilioVerificationService, JwtAuthGuard],
  exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
