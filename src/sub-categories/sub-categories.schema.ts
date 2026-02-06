import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Category } from '../categories/categories.schema';
import { AttributeGroup } from '../attribute-groups/attribute-groups.schema';

export type SubCategoryDocument = Document & SubCategory;

@Schema({ timestamps: true })
export class SubCategory {
  @Prop({ required: true })
  name: string;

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
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'AttributeGroup' }],
    default: [],
  })
  attributeGroups: (AttributeGroup | string)[];

  @Prop({ type: String })
  hsnCode: string;

  @Prop({ default: false })
  archive: boolean;
}

export const SubCategorySchema = SchemaFactory.createForClass(SubCategory);
