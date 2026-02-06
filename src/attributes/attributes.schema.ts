import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum AttributeType {
  TEXT = 'text',
  NUMBER = 'number',
  BOOLEAN = 'boolean',
  DATE = 'date',
  COLOR = 'color',
  TEXTAREA = 'textarea',
  EMAIL = 'email',
  URL = 'url'
}

export type AttributeDocument = Document & Attribute;

@Schema({ timestamps: true })
export class Attribute {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ 
    required: true,
    enum: AttributeType,
    type: String,
  })
  type: AttributeType;

  @Prop({ default: false })
  archive: boolean;
}

export const AttributeSchema = SchemaFactory.createForClass(Attribute);
