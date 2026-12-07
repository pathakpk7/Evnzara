import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateRazorpayOrderDto {
  @IsInt()
  @Min(100, { message: 'Minimum payment amount is 100 paise (INR 1.00)' })
  amount!: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  receipt?: string;
}

export class VerifyRazorpayPaymentDto {
  @IsString()
  @IsNotEmpty({ message: 'razorpay_order_id is required' })
  razorpay_order_id!: string;

  @IsString()
  @IsNotEmpty({ message: 'razorpay_payment_id is required' })
  razorpay_payment_id!: string;

  @IsString()
  @IsNotEmpty({ message: 'razorpay_signature is required' })
  razorpay_signature!: string;
}
