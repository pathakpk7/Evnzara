import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class PublicRsvpDto {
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
  @IsIn(['GOING', 'MAYBE', 'DECLINED'])
  rsvpStatus!: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  plusOnes?: number;

  @IsString()
  @IsOptional()
  dietaryNotes?: string;

  @IsBoolean()
  @IsOptional()
  consentAccepted?: boolean;

  @IsString()
  @IsOptional()
  chapterAccess?: string;

  @IsString()
  @IsOptional()
  accessCode?: string;
}

export class CreatePublicOrderDto {
  @IsString()
  @IsNotEmpty()
  tierId!: string;

  @IsString()
  @IsNotEmpty()
  buyerName!: string;

  @IsEmail()
  buyerEmail!: string;

  @IsString()
  @IsOptional()
  buyerPhone?: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsBoolean()
  @IsOptional()
  consentAccepted?: boolean;

  @IsString()
  @IsOptional()
  accessCode?: string;
}

export class ConfirmPublicOrderDto {
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @IsString()
  @IsOptional()
  razorpayOrderId?: string;

  @IsString()
  @IsOptional()
  razorpayPaymentId?: string;

  @IsString()
  @IsOptional()
  razorpaySignature?: string;
}
