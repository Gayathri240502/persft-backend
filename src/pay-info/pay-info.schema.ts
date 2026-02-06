import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PayInfoDocument = Document & PayInfo;

// Extend Document type to include _id for TypeScript
export interface PayInfoWithId extends PayInfo {
  _id: any;
}

@Schema({ timestamps: true })
export class PayInfo {
  @Prop({ required: true, type: Number })
  designAmount: number;

  @Prop({ 
    required: true, 
    type: Number, 
    min: 0, 
    max: 100,
    validate: {
      validator: (value: number) => value >= 0 && value <= 100,
      message: 'Partial amount must be between 0 and 100'
    } 
  })
  partialAmount: number;

  @Prop({ default: false })
  archive: boolean;
}

export const PayInfoSchema = SchemaFactory.createForClass(PayInfo);
