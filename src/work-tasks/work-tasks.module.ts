import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WorkGroupsModule } from '../work-groups/work-groups.module';
import { WorkTasksController } from './work-tasks.controller';
import { WorkTask, WorkTaskSchema } from './work-tasks.schema';
import { WorkTasksService } from './work-tasks.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WorkTask.name, schema: WorkTaskSchema },
    ]),
    WorkGroupsModule, // Import to use WorkGroupsService
  ],
  controllers: [WorkTasksController],
  providers: [WorkTasksService],
  exports: [WorkTasksService], // Export the service for use in other modules if needed
})
export class WorkTasksModule {}
