import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ResidenceTypesService } from './residence-types.service';
import { ResidenceTypesController } from './residence-types.controller';
import { ResidenceType, ResidenceTypeSchema } from './residence-types.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ResidenceType.name, schema: ResidenceTypeSchema },
    ]),
  ],
  controllers: [ResidenceTypesController],
  providers: [ResidenceTypesService],
  exports: [ResidenceTypesService], // Export the service for use in other modules
})
export class ResidenceTypesModule {}
