import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoriesModule } from '../categories/categories.module';
import { AttributeGroupsModule } from '../attribute-groups/attribute-groups.module';
import { SubCategoriesController } from './sub-categories.controller';
import { SubCategory, SubCategorySchema } from './sub-categories.schema';
import { SubCategoriesService } from './sub-categories.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SubCategory.name, schema: SubCategorySchema },
    ]),
    CategoriesModule, // Import to use CategoriesService
    AttributeGroupsModule, // Import to use AttributeGroupsService
  ],
  controllers: [SubCategoriesController],
  providers: [SubCategoriesService],
  exports: [SubCategoriesService], // Export the service for use in other modules if needed
})
export class SubCategoriesModule {}
