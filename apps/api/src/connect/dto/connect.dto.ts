import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export const GUEST_SEGMENTS = ['VIP', 'SPEAKER', 'MEDIA', 'SPONSOR', 'GENERAL', 'FAMILY'] as const;
export const RSVP_STATUSES = ['INVITED', 'GOING', 'MAYBE', 'DECLINED'] as const;
export const INVITE_CHANNELS = ['WHATSAPP', 'EMAIL', 'SMS', 'SHARE_LINK'] as const;

export class CreateGuestDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  @IsIn(GUEST_SEGMENTS)
  segment?: string;

  @IsString()
  @IsOptional()
  @IsIn(RSVP_STATUSES)
  rsvpStatus?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  plusOnes?: number;

  @IsString()
  @IsOptional()
  dietaryNotes?: string;

  @IsString()
  @IsOptional()
  chapterAccess?: string;
}

export class UpdateGuestDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @IsIn(GUEST_SEGMENTS)
  segment?: string;

  @IsString()
  @IsOptional()
  @IsIn(RSVP_STATUSES)
  rsvpStatus?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  plusOnes?: number;

  @IsString()
  @IsOptional()
  dietaryNotes?: string;
}

export class DispatchInvitationDto {
  @IsString()
  @IsIn(INVITE_CHANNELS)
  channel!: string;

  @IsString()
  @IsOptional()
  guestId?: string;

  @IsString()
  @IsNotEmpty()
  messagePreview!: string;
}

export class CreateTicketTierDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsInt()
  @Min(1)
  quantityTotal!: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
