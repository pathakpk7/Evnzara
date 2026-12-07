import {
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export const LEAD_STAGES = [
  'NEW_LEAD',
  'CONTACTED',
  'REQUIREMENTS_COLLECTED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
  'LOST',
] as const;

export const COMM_CHANNELS = ['CALL', 'EMAIL', 'WHATSAPP', 'MEETING', 'NOTE'] as const;
export const PROPOSAL_STATUSES = ['DRAFT', 'SENT', 'APPROVED', 'REJECTED'] as const;

export class CreateClientDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  companyName?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  @IsIn(LEAD_STAGES)
  leadStage?: string;

  @IsString()
  @IsOptional()
  requirements?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateClientDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  companyName?: string;

  @IsString()
  @IsOptional()
  @IsIn(LEAD_STAGES)
  leadStage?: string;

  @IsString()
  @IsOptional()
  requirements?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class AddCommunicationDto {
  @IsString()
  @IsIn(COMM_CHANNELS)
  channel!: string;

  @IsString()
  @IsNotEmpty()
  summary!: string;
}

export class CreateProposalDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  @IsOptional()
  eventId?: string;

  @IsString()
  @IsOptional()
  summary?: string;

  @IsString()
  @IsOptional()
  @IsIn(PROPOSAL_STATUSES)
  status?: string;
}

export class CreateClientInvoiceDto {
  @IsString()
  @IsNotEmpty()
  eventId!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsDateString()
  @IsOptional()
  dueDate?: string;
}

export class RecordClientPaymentDto {
  @IsNumber()
  @Min(1)
  amount!: number;

  @IsString()
  @IsIn(['BANK_TRANSFER', 'UPI', 'RAZORPAY', 'CASH', 'CHEQUE'])
  method!: string;

  @IsString()
  @IsOptional()
  referenceNo?: string;
}
