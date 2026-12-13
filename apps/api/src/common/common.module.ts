import { Global, Module } from '@nestjs/common';
import { AccessControlService } from './access-control.service';
import { AuditService } from './audit.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [AccessControlService, AuditService, StorageService],
  exports: [AccessControlService, AuditService, StorageService],
})
export class CommonModule {}
