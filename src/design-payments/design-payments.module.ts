import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DesignPaymentsController } from './design-payments.controller';
import { DesignPaymentsService } from './design-payments.service';
import { DesignPayment, DesignPaymentSchema } from './design-payments.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DesignPayment.name, schema: DesignPaymentSchema },
    ]),
  ],
  controllers: [DesignPaymentsController],
  providers: [DesignPaymentsService],
  exports: [DesignPaymentsService],
})
export class DesignPaymentsModule {}
