import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { KeycloakService } from './keycloak.service';
import { MongooseModule } from '@nestjs/mongoose';
import { KeycloakConnectModule } from 'nest-keycloak-connect';
import { UsersSchema } from 'src/users/users.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'User', schema: UsersSchema }]),
    KeycloakConnectModule.register({
      authServerUrl: "https://keycloak.brvteck.com",
      realm: "persft-dev",
      clientId: "persft-dev",
      secret: "40ZxlvLWAPVBXFHtCzIg6r3j1Bh41lcS",
    }),
  ],
  controllers: [AuthController],
  providers: [KeycloakService],
  exports:[KeycloakService],
})
export class AuthModule {}
