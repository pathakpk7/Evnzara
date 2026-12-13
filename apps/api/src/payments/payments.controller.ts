import { Body, Controller, Headers, HttpCode, Post, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../common/guards/auth.guard';
import { CreateRazorpayOrderDto, VerifyRazorpayPaymentDto } from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Razorpay Payments & Webhooks')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Post('payments/create-order')
  createOrder(@Body() dto: CreateRazorpayOrderDto) {
    return this.paymentsService.createOrder({
      amountPaise: dto.amount,
      currency: dto.currency,
      receipt: dto.receipt,
    });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Post('payments/verify')
  @HttpCode(200)
  verifyPayment(@Body() dto: VerifyRazorpayPaymentDto) {
    return this.paymentsService.verifyPaymentOrThrow(
      dto.razorpay_order_id,
      dto.razorpay_payment_id,
      dto.razorpay_signature,
    );
  }

  @Post('webhooks/razorpay')
  @HttpCode(200)
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Body() payload: Record<string, unknown>,
  ) {
    return this.paymentsService.handleWebhook(req.rawBody, signature, payload as never);
  }
}
