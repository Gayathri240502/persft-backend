import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DesignsService } from './designs.service';
import { DesignsController } from './designs.controller';
import { Design, DesignSchema } from './designs.schema';
import { ResidenceTypesModule } from '../residence-types/residence-types.module';
import { RoomTypesModule } from '../room-types/room-types.module';
import { ThemesModule } from '../themes/themes.module';
import { BudgetCategoriesModule } from '../budget-categories/budget-categories.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Design.name, schema: DesignSchema },
    ]),
    ResidenceTypesModule, // Import the ResidenceTypesModule to use its service
    RoomTypesModule, // Import the RoomTypesModule to use its service
    ThemesModule, // Import the ThemesModule to use its service
    BudgetCategoriesModule, // Import the BudgetCategoriesModule to use its service
  ],
  controllers: [DesignsController],
  providers: [DesignsService],
  exports: [DesignsService], // Export the service for use in other modules
})
export class DesignsModule {}
