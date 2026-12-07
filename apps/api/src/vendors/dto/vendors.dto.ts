import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export const VENDOR_CATEGORIES = [
  'PHOTOGRAPHY',
  'VIDEOGRAPHY',
  'CATERING',
  'DECORATION',
  'DECOR',
  'LIGHTING',
  'SOUND',
  'AV_TECH',
  'TRANSPORTATION',
  'ACCOMMODATION',
  'ENTERTAINMENT',
  'PRINTING',
  'SECURITY',
  'LOGISTICS',
  'VENUE',
] as const;

export const EVENT_VENDOR_STATUSES = [
  'SHORTLISTED',
  'QUOTED',
  'BOOKED',
  'COMPLETED',
  'CANCELLED',
] as const;

export const PAYMENT_STATUSES = ['PENDING', 'PARTIAL', 'PAID'] as const;

export class CreateVendorDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsIn(VENDOR_CATEGORIES)
  category!: string;

  @IsString()
  @IsNotEmpty()
  contactName!: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsOptional()
  serviceDescription?: string;

  @IsString()
  @IsOptional()
  pricingInfo?: string;

  @IsBoolean()
  @IsOptional()
  verified?: boolean;

  @IsBoolean()
  @IsOptional()
  publicListed?: boolean;

  @IsString()
  @IsOptional()
  gstNumber?: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  @IsOptional()
  rating?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class AssignEventVendorDto {
  @IsString()
  @IsNotEmpty()
  vendorId!: string;

  @IsString()
  @IsNotEmpty()
  roleLabel!: string;

  @IsNumber()
  @Min(0)
  quotedAmount!: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  agreedAmount?: number;

  @IsString()
  @IsOptional()
  @IsIn(['PENDING', 'CONFIRMED', 'UNAVAILABLE'])
  availabilityStatus?: string;

  @IsString()
  @IsOptional()
  serviceSpecs?: string;

  @IsString()
  @IsOptional()
  internalFeedback?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_VENDOR_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  contractNotes?: string;
}

export class UpdateEventVendorDto {
  @IsString()
  @IsOptional()
  roleLabel?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quotedAmount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  agreedAmount?: number;

  @IsString()
  @IsOptional()
  @IsIn(['PENDING', 'CONFIRMED', 'UNAVAILABLE'])
  availabilityStatus?: string;

  @IsString()
  @IsOptional()
  serviceSpecs?: string;

  @IsString()
  @IsOptional()
  internalFeedback?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_VENDOR_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  contractNotes?: string;
}

export class CreateBudgetItemDto {
  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  @Min(0)
  estimatedAmount!: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  committedAmount?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class CreateExpenseDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: string;

  @IsString()
  @IsOptional()
  budgetItemId?: string;

  @IsString()
  @IsOptional()
  vendorId?: string;

  @IsString()
  @IsOptional()
  receiptRef?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateExpenseDto {
  @IsString()
  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  receiptRef?: string;
}

export class VendorPortalQuoteDto {
  @IsNumber()
  @Min(0)
  quotedAmount!: number;

  @IsString()
  @IsIn(['PENDING', 'CONFIRMED', 'UNAVAILABLE'])
  availabilityStatus!: string;

  @IsString()
  @IsOptional()
  serviceSpecs?: string;
}

export class MarketplaceEnquiryDto {
  @IsString()
  @IsNotEmpty()
  requesterOrg!: string;

  @IsString()
  @IsNotEmpty()
  requesterName!: string;

  @IsString()
  @IsNotEmpty()
  requesterEmail!: string;

  @IsString()
  @IsOptional()
  eventDate?: string;

  @IsString()
  @IsNotEmpty()
  message!: string;
}
