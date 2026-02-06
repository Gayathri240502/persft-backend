import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WorkGroupsModule } from '../work-groups/work-groups.module';
import { WorkTasksModule } from '../work-tasks/work-tasks.module';
import { WorksController } from './works.controller';
import { Works, WorksSchema } from './works.schema';
import { WorksService } from './works.service';
import { WorkGroup, WorkGroupSchema } from '../work-groups/work-groups.schema';
import { WorkTask, WorkTaskSchema } from '../work-tasks/work-tasks.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Works.name, schema: WorksSchema },
      { name: WorkGroup.name, schema: WorkGroupSchema },
      { name: WorkTask.name, schema: WorkTaskSchema },
    ]),
    WorkGroupsModule, // Import to use WorkGroupsService
    WorkTasksModule, // Import to use WorkTasksService
  ],
  controllers: [WorksController],
  providers: [WorksService],
  exports: [WorksService], // Export the service for use in other modules if needed
})
export class WorksModule {}
