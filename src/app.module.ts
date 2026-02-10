import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AuthGuard, KeycloakConnectModule, RoleGuard } from 'nest-keycloak-connect';
import { APP_GUARD } from '@nestjs/core';
import { ResidenceTypesModule } from './residence-types/residence-types.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { ThemesModule } from './themes/themes.module';
import { DesignsModule } from './designs/designs.module';
import { AttributesModule } from './attributes/attributes.module';
import { AttributeGroupsModule } from './attribute-groups/attribute-groups.module';
import { CategoriesModule } from './categories/categories.module';
import { SubCategoriesModule } from './sub-categories/sub-categories.module';
import { WorkGroupsModule } from './work-groups/work-groups.module';
import { WorkTasksModule } from './work-tasks/work-tasks.module';
import { WorksModule } from './works/works.module';
import { ProjectsModule } from './projects/projects.module';
import { MenusModule } from './menus/menus.module';
import { ProductsModule } from './products/products.module';
import { LocationsModule } from './locations/locations.module';
import { MerchantsModule } from './merchants/merchants.module';
import { ShopsModule } from './shops/shops.module';
import { KiosksModule } from './kiosks/kiosks.module';
import { PayInfoModule } from './pay-info/pay-info.module';
import { DesignPaymentsModule } from './design-payments/design-payments.module';
import { DesignOrdersModule } from './design-orders/design-orders.module';
import { WorkOrdersModule } from './work-orders/work-orders.module';
import { MerchantPortalModule } from './merchant-portal/merchant-portal.module';
import { BudgetCategoriesModule } from './budget-categories/budget-categories.module';
import { ServiceChargesModule } from './service-charges/service-charges.module';

@Module({
  imports: [
    KeycloakConnectModule.registerAsync({
      useFactory: async (configService: ConfigService) => ({
        authServerUrl: configService.getOrThrow<string>('KEYCLOAK_URL'),
        realm: configService.getOrThrow<string>('KEYCLOAK_REALM'),
        clientId: configService.getOrThrow<string>('KEYCLOAK_CLIENT_ID'),
        secret: configService.getOrThrow<string>('KEYCLOAK_CLIENT_SECRET'),
      }),
      inject: [ConfigService],
    }),
    // Import ConfigModule first so ConfigService is available for injection
    ConfigModule.forRoot({
      isGlobal: true, // Make configuration globally available
      envFilePath: ['.env.local', '.env'],
    }),
    MongooseModule.forRootAsync({
      useFactory: async (configService: ConfigService) => {
        const mongoUri = `mongodb://${configService.getOrThrow<string>('MONGODB_USERNAME')}:${configService.getOrThrow<string>('MONGODB_PASSWORD')}@${configService.getOrThrow<string>('MONGODB_HOST')}:${configService.getOrThrow<string>('MONGODB_PORT')}/?directConnection=true`;
        const caFile = configService.getOrThrow<string>('MONGODB_CA_FILE_PATH');
        const keyFile = configService.getOrThrow<string>(
          'MONGODB_KEY_FILE_PATH',
        );
        // const keyPassword = configService.getOrThrow<string>(
        //   'MONGODB_KEY_FILE_PASSWORD',
        // );
        const dbName = configService.getOrThrow<string>('MONGODB_DB_NAME');
        return {
          uri: mongoUri,
          dbName: dbName,
          tls: true,
          tlsCAFile: caFile,
          tlsCertificateKeyFile: keyFile,
          //tlsCertificateKeyFilePassword: keyPassword,
          tlsAllowInvalidHostnames: true,
        };
      },
      inject: [ConfigService],
    }),
    // Import other modules
    UserModule,
    AuthModule,
    ResidenceTypesModule,
    RoomTypesModule,
    ThemesModule,
    DesignsModule,
    AttributesModule,
    AttributeGroupsModule,
    CategoriesModule,
    SubCategoriesModule,
    WorkGroupsModule,
    WorkTasksModule,
    WorksModule,
    ProjectsModule,
    MenusModule,
    ProductsModule,
    LocationsModule,
    MerchantsModule,
    ShopsModule,
    KiosksModule,
    PayInfoModule,
    DesignPaymentsModule,
    DesignOrdersModule,
    WorkOrdersModule,
    MerchantPortalModule,
    BudgetCategoriesModule,
    ServiceChargesModule,
  ],
  controllers: [AppController],
  providers: [AppService, {
    provide: APP_GUARD,
    useClass: AuthGuard,
  },
    {
      provide: APP_GUARD,
      useClass: RoleGuard,
    }],
})
export class AppModule { }
