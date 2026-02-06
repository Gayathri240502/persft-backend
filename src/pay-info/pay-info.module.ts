import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PayInfoController } from './pay-info.controller';
import { PayInfoService } from './pay-info.service';
import { PayInfo, PayInfoSchema } from './pay-info.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PayInfo.name, schema: PayInfoSchema }
    ])
  ],
  controllers: [PayInfoController],
  providers: [PayInfoService],
  exports: [PayInfoService]
})
export class PayInfoModule {}
