import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const ORG_ROLES = ['OWNER', 'ADMIN', 'PLANNER', 'COORDINATOR', 'FINANCE', 'VIEWER'] as const;
export const PLAN_TIERS = ['FREE', 'STARTER', 'PROFESSIONAL', 'AGENCY_PRO', 'ENTERPRISE'] as const;

export class CreateOrgDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  currency?: string;
}

export class UpdateOrgDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  brandColor?: string;
}

export class AddMemberDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsIn(ORG_ROLES)
  role!: string;
}

export class UpdateMemberRoleDto {
  @IsString()
  @IsIn(ORG_ROLES)
  role!: string;
}

export class ChangePlanDto {
  @IsString()
  @IsIn(PLAN_TIERS)
  plan!: string;

  @IsString()
  @IsIn(['MONTHLY', 'ANNUAL'])
  billingCycle!: string;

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
