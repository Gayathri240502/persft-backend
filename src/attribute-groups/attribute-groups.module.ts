import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AttributesModule } from '../attributes/attributes.module';
import { AttributeGroupsController } from './attribute-groups.controller';
import { AttributeGroup, AttributeGroupSchema } from './attribute-groups.schema';
import { AttributeGroupsService } from './attribute-groups.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AttributeGroup.name, schema: AttributeGroupSchema },
    ]),
    AttributesModule, // Import to have access to AttributesService
  ],
  controllers: [AttributeGroupsController],
  providers: [AttributeGroupsService],
  exports: [AttributeGroupsService], // Export the service for use in other modules
})
export class AttributeGroupsModule {}
