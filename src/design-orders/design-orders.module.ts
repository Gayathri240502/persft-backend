import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KeycloakConnectModule } from 'nest-keycloak-connect';
import { DesignOrdersController } from './design-orders.controller';
import { DesignOrdersService } from './design-orders.service';
import { DesignOrder, DesignOrderSchema } from './schemas/design-order.schema';
import { Users, UsersSchema } from '../users/users.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DesignOrder.name, schema: DesignOrderSchema },
      { name: Users.name, schema: UsersSchema },
    ]),
    KeycloakConnectModule.register({
      authServerUrl: "https://keycloak.brvteck.com",
      realm: "persft-dev",
      clientId: "persft-dev",
      secret: "40ZxlvLWAPVBXFHtCzIg6r3j1Bh41lcS",
    }),
  ],
  controllers: [DesignOrdersController],
  providers: [DesignOrdersService],
  exports: [DesignOrdersService],
})
export class DesignOrdersModule {}
