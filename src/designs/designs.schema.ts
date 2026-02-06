import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { ResidenceType } from '../residence-types/residence-types.schema';
import { RoomType } from '../room-types/room-types.schema';
import { Theme } from '../themes/themes.schema';
import { BudgetCategory } from '../budget-categories/budget-categories.schema';

export type DesignDocument = Document & Design;

/**
 * Design combination interface for type definition
 */
export interface DesignCombination {
  residenceType: string;
  roomType: string;
  theme: string;
}

@Schema({ timestamps: true })
export class Design {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ required: true })
  coohomUrl: string;

  @Prop()
  thumbnail: string;

  @Prop({
    type: [{
      residenceType: { type: MongooseSchema.Types.ObjectId, ref: 'ResidenceType', required: true },
      roomType: { type: MongooseSchema.Types.ObjectId, ref: 'RoomType', required: true },
      theme: { type: MongooseSchema.Types.ObjectId, ref: 'Theme', required: true }
    }],
    required: true
  })
  combinations: DesignCombination[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'BudgetCategory', required: true })
  budgetCategory: BudgetCategory | string;

  @Prop({ required: true, min: 0, max: Number.MAX_SAFE_INTEGER })
  price: number;

  @Prop({ default: false })
  archive: boolean;
}

export const DesignSchema = SchemaFactory.createForClass(Design);
