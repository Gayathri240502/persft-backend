import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ShopsService } from './shops.service';
import { ShopsController } from './shops.controller';
import { Shop, ShopSchema } from './schemas/shop.schema';
import { UserModule } from '../users/users.module';
import { Category, CategorySchema } from '../categories/categories.schema';
import { SubCategory, SubCategorySchema } from '../sub-categories/sub-categories.schema';
import { Country, CountrySchema } from '../locations/schemas/country.schema';
import { State, StateSchema } from '../locations/schemas/state.schema';
import { City, CitySchema } from '../locations/schemas/city.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Shop.name, schema: ShopSchema },
      { name: Category.name, schema: CategorySchema },
      { name: SubCategory.name, schema: SubCategorySchema },
      { name: Country.name, schema: CountrySchema },
      { name: State.name, schema: StateSchema },
      { name: City.name, schema: CitySchema },
    ]),
    UserModule,
  ],
  controllers: [ShopsController],
  providers: [ShopsService],
  exports: [ShopsService],
})
export class ShopsModule {}
