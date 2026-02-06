import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KeycloakConnectModule } from 'nest-keycloak-connect';
import { WorkOrdersController } from './work-orders.controller';
import { WorkOrdersService } from './work-orders.service';
import { WorkOrder, WorkOrderSchema } from './schemas/work-order.schema';
import { Users, UsersSchema } from '../users/users.schema';
import { Merchant, MerchantSchema } from '../merchants/schemas/merchant.schema';

@Module({
  imports: [
    KeycloakConnectModule.registerAsync({
      useFactory: () => ({
        authServerUrl: "https://keycloak.brvteck.com",
        realm: "persft-dev",
        clientId: "persft-dev",
        secret: "40ZxlvLWAPVBXFHtCzIg6r3j1Bh41lcS",
      })
    }),
    MongooseModule.forFeature([
      { name: WorkOrder.name, schema: WorkOrderSchema },
      { name: Users.name, schema: UsersSchema },
      { name: Merchant.name, schema: MerchantSchema },
    ]),
  ],
  controllers: [WorkOrdersController],
  providers: [WorkOrdersService],
  exports: [WorkOrdersService],
})
export class WorkOrdersModule {}
