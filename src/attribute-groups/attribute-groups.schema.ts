import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Attribute } from '../attributes/attributes.schema';

export type AttributeGroupDocument = Document & AttributeGroup;

/**
 * AttributeItem represents an attribute with its ordering within a group
 */
export interface AttributeItem {
  attributeId: string; // Store only the ID as a string
  order: number;       // The order within the group
}

@Schema({ timestamps: true })
export class AttributeGroup {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ type: [{ attributeId: { type: String, required: true }, order: { type: Number, required: true } }], default: [] })
  attributes: AttributeItem[];

  @Prop({ default: false })
  archive: boolean;
}

export const AttributeGroupSchema = SchemaFactory.createForClass(AttributeGroup);
