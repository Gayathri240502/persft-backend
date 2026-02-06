import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ServiceChargesController } from './service-charges.controller';
import { ServiceChargesService } from './service-charges.service';
import {
  ServiceChargeConfig,
  ServiceChargeConfigSchema,
} from './schemas/service-charge-config.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ServiceChargeConfig.name, schema: ServiceChargeConfigSchema },
    ]),
  ],
  controllers: [ServiceChargesController],
  providers: [ServiceChargesService],
  exports: [ServiceChargesService],
})
export class ServiceChargesModule {}
