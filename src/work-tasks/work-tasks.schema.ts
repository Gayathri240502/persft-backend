import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { WorkGroup } from '../work-groups/work-groups.schema';

export type WorkTaskDocument = Document & WorkTask;

@Schema({ timestamps: true })
export class WorkTask {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'WorkGroup',
    required: true,
  })
  workGroup: WorkGroup | string;

  @Prop({ required: true, min: 0 })
  targetDays: number;

  @Prop({ required: true, min: 0 })
  bufferDays: number;

  @Prop({ required: true, min: 0 })
  poDays: number;

  @Prop({ default: false })
  archive: boolean;
}

export const WorkTaskSchema = SchemaFactory.createForClass(WorkTask);
