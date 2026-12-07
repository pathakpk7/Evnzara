import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from './prisma/prisma.module';
import { CommonModule } from './common/common.module';
import { AuthModule } from './auth/auth.module';
import { OrgsModule } from './orgs/orgs.module';
import { ClientsModule } from './clients/clients.module';
import { EventsModule } from './events/events.module';
import { VendorsModule } from './vendors/vendors.module';
import { ConnectModule } from './connect/connect.module';
import { CommandModule } from './command/command.module';
import { AiModule } from './ai/ai.module';
import { InsightsModule } from './insights/insights.module';
import { MemoriesModule } from './memories/memories.module';
import { PublicModule } from './public/public.module';
import { PaymentsModule } from './payments/payments.module';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  imports: [
    PrismaModule,
    CommonModule,
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'evnzara-dev-super-secret-change-in-production',
      signOptions: { expiresIn: '7d' },
    }),
    AuthModule,
    OrgsModule,
    ClientsModule,
    EventsModule,
    VendorsModule,
    ConnectModule,
    CommandModule,
    AiModule,
    InsightsModule,
    MemoriesModule,
    PublicModule,
    PaymentsModule,
  ],
})
export class AppModule {}
