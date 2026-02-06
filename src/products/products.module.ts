import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AttributeGroupsModule } from '../attribute-groups/attribute-groups.module';
import { AttributesModule } from '../attributes/attributes.module';
import { CategoriesModule } from '../categories/categories.module';
import { SubCategoriesModule } from '../sub-categories/sub-categories.module';
import { WorkGroupsModule } from '../work-groups/work-groups.module';
import { WorkTasksModule } from '../work-tasks/work-tasks.module';
import { ProductsController } from './products.controller';
import { Product, ProductSchema } from './products.schema';
import { ProductsService } from './products.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
    ]),
    CategoriesModule, // Import for CategoriesService
    SubCategoriesModule, // Import for SubCategoriesService
    WorkGroupsModule, // Import for WorkGroupsService
    WorkTasksModule, // Import for WorkTasksService
    AttributeGroupsModule, // Import for AttributeGroupsService
    AttributesModule, // Import for AttributesService
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService], // Export for use in other modules if needed
})
export class ProductsModule {}
