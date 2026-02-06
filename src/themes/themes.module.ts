import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThemesService } from './themes.service';
import { ThemesController } from './themes.controller';
import { Theme, ThemeSchema } from './themes.schema';
import { RoomTypesModule } from '../room-types/room-types.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Theme.name, schema: ThemeSchema },
    ]),
    RoomTypesModule, // Import the RoomTypesModule to use its service
  ],
  controllers: [ThemesController],
  providers: [ThemesService],
  exports: [ThemesService], // Export the service for use in other modules
})
export class ThemesModule {}
