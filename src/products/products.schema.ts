import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Category } from '../categories/categories.schema';
import { SubCategory } from '../sub-categories/sub-categories.schema';
import { WorkGroup } from '../work-groups/work-groups.schema';
import { WorkTask } from '../work-tasks/work-tasks.schema';
import { Attribute } from '../attributes/attributes.schema';

export type ProductDocument = Document & Product;

/**
 * Interface for attribute values without generating subdocuments
 */
export interface IAttributeValue {
  attribute: string; // Store just the ID, not a full subdocument
  value: string;
}

/**
 * Define the structure for attribute values in a way that won't generate _ids
 */
export const AttributeValueSchema = new MongooseSchema({
  attribute: {
    type: MongooseSchema.Types.ObjectId,
    ref: 'Attribute',
    required: true,
  },
  value: { type: String, required: true },
}, { _id: false }); // This prevents MongoDB from adding _id to each element

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  sku: string;

  @Prop({ required: true })
  price: number;

  @Prop()
  brand: string;

  @Prop()
  modelName: string;

  @Prop()
  coohomId: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Category',
    required: true,
  })
  category: Category | string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'SubCategory',
    required: true,
  })
  subCategory: SubCategory | string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'WorkGroup',
    required: true,
  })
  workGroup: WorkGroup | string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'WorkTask',
    required: true,
  })
  workTask: WorkTask | string;

  @Prop({ type: [AttributeValueSchema], default: [] })
  attributeValues: IAttributeValue[];

  @Prop({ default: false })
  archive: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
