import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WorkGroupsController } from './work-groups.controller';
import { WorkGroup, WorkGroupSchema } from './work-groups.schema';
import { WorkGroupsService } from './work-groups.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WorkGroup.name, schema: WorkGroupSchema },
    ]),
  ],
  controllers: [WorkGroupsController],
  providers: [WorkGroupsService],
  exports: [WorkGroupsService], // Export the service for use in other modules if needed
})
export class WorkGroupsModule {}
