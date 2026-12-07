import { Global, Module } from '@nestjs/common';
import { AccessControlService } from './access-control.service';
import { AuditService } from './audit.service';

@Global()
@Module({
  providers: [AccessControlService, AuditService],
  exports: [AccessControlService, AuditService],
})
export class CommonModule {}
