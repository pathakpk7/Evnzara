import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const INCIDENT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export const INCIDENT_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'] as const;

export class ScanCheckInDto {
  @IsString()
  @IsNotEmpty()
  passCode!: string;

  @IsString()
  @IsOptional()
  chapterTitle?: string;
}

export class CreateIncidentDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsOptional()
  @IsIn(INCIDENT_SEVERITIES)
  severity?: string;

  @IsString()
  @IsOptional()
  assignedTo?: string;
}

export class UpdateIncidentDto {
  @IsString()
  @IsOptional()
  @IsIn(INCIDENT_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  assignedTo?: string;
}
