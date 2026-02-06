import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { WorkGroup } from '../work-groups/work-groups.schema';
import { WorkTask } from '../work-tasks/work-tasks.schema';

export type WorksDocument = Document & Works;

/**
 * WorkTaskItem represents a work task with its ordering within a work group
 */
export class WorkTaskItem {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'WorkTask',
    required: true,
  })
  workTask: WorkTask | string;

  @Prop({ required: true, min: 0 })
  order: number;
}

const WorkTaskItemSchema = SchemaFactory.createForClass(WorkTaskItem);

/**
 * WorkGroupItem represents a work group with its ordering and associated tasks
 */
export class WorkGroupItem {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'WorkGroup',
    required: true,
  })
  workGroup: WorkGroup | string;

  @Prop({ required: true, min: 0 })
  order: number;

  @Prop({ type: [WorkTaskItemSchema], default: [] })
  workTasks: WorkTaskItem[];
}

const WorkGroupItemSchema = SchemaFactory.createForClass(WorkGroupItem);

@Schema({ timestamps: true })
export class Works {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ type: [WorkGroupItemSchema], default: [] })
  workGroups: WorkGroupItem[];

  @Prop({ default: false })
  archive: boolean;
}

export const WorksSchema = SchemaFactory.createForClass(Works);
