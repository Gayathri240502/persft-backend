import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RoomTypesService } from './room-types.service';
import { RoomTypesController } from './room-types.controller';
import { RoomType, RoomTypeSchema } from './room-types.schema';
import { ResidenceTypesModule } from '../residence-types/residence-types.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RoomType.name, schema: RoomTypeSchema },
    ]),
    ResidenceTypesModule, // Import the ResidenceTypesModule to use its service
  ],
  controllers: [RoomTypesController],
  providers: [RoomTypesService],
  exports: [RoomTypesService], // Export the service for use in other modules
})
export class RoomTypesModule {}
