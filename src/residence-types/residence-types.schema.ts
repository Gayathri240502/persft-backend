import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ResidenceTypeDocument = Document & ResidenceType;

@Schema({ timestamps: true })
export class ResidenceType {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({ default: false })
  archive: boolean;
}

export const ResidenceTypeSchema = SchemaFactory.createForClass(ResidenceType);
