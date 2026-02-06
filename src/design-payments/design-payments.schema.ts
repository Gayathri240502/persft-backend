import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type DesignPaymentDocument = Document & DesignPayment;

@Schema({ timestamps: true })
export class DesignPayment {
  @Prop({ type: String, required: true })
  customerId: string;

  @Prop({ type: String, required: true })
  projectId: string;
  
  @Prop({ type: String, required: true })
  projectName: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  orderId: string;

  @Prop({ required: true })
  paymentId: string;

  @Prop({ required: true })
  signature: string;

  @Prop({ required: true })
  validUntil: Date;

  @Prop({ default: true })
  isValid: boolean;
}

export const DesignPaymentSchema = SchemaFactory.createForClass(DesignPayment);

// Add indexes for search performance
DesignPaymentSchema.index({ customerId: 1, projectName: 1 });
DesignPaymentSchema.index({ orderId: 1, paymentId: 1 });
DesignPaymentSchema.index({ projectName: 'text' });
DesignPaymentSchema.index({ createdAt: -1 }); // For sorting
