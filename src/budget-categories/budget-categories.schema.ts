import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BudgetCategoryDocument = Document & BudgetCategory;

@Schema({ timestamps: true })
export class BudgetCategory {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({ default: false })
  archive: boolean;
}

export const BudgetCategorySchema = SchemaFactory.createForClass(BudgetCategory);
