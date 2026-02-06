import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type WorkGroupDocument = Document & WorkGroup;

@Schema({ timestamps: true })
export class WorkGroup {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ default: false })
  archive: boolean;
}

export const WorkGroupSchema = SchemaFactory.createForClass(WorkGroup);
