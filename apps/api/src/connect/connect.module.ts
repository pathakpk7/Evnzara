import { Module } from '@nestjs/common';
import { ConnectController } from './connect.controller';
import { ConnectService } from './connect.service';
import { MessagingProvider } from './messaging.provider';

@Module({
  controllers: [ConnectController],
  providers: [ConnectService, MessagingProvider],
  exports: [ConnectService],
})
export class ConnectModule {}
