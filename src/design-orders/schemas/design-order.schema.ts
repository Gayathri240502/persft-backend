import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type DesignOrderDocument = DesignOrder & Document;

export enum DesignOrderStatus {
  CREATED = 'created',
  DESIGN_RECEIVED = 'design_received',
  PENDING_CUSTOMER_REVIEW = 'pending_customer_review',
  BOOKING_PAYMENT_PENDING = 'booking_payment_pending',
  BOOKING_PAYMENT_DONE = 'booking_payment_done',
  PROCESSING_PAYMENT_PENDING = 'processing_payment_pending',
  PROCESSING_PAYMENT_DONE = 'processing_payment_done',
  PRE_DELIVERY_PAYMENT_PENDING = 'pre_delivery_payment_pending',
  PRE_DELIVERY_PAYMENT_DONE = 'pre_delivery_payment_done',
  COMPLETION_PAYMENT_PENDING = 'completion_payment_pending',
  COMPLETION_PAYMENT_DONE = 'completion_payment_done',
  CANCELLED = 'cancelled',
}

export enum PaymentStage {
  BOOKING = 'booking',
  PROCESSING = 'processing',
  PRE_DELIVERY = 'pre_delivery',
  COMPLETION = 'completion',
}

export interface PaymentStageInfo {
  stage: PaymentStage;
  percentage: number;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  paymentId?: string;
  paymentOrderId?: string;
  paymentTimestamp?: Date;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  signature?: string;
  attempts: number;
  lastAttemptAt?: Date;
  completedAt?: Date;
  failedAt?: Date;
}

/**
 * Flat information from Coohom API
 */
export interface FlatInfoData {
  bhkType: '2bhk' | '3bhk';
  totalAreaSqm: number;
  totalAreaSqft: number;
  bedroomCount: number;
  bathroomCount: number;
  floorHeight: number;
  roomDetails: Array<{
    id: string;
    name: string;
    areaSqm: number;
    perimeterM: number;
  }>;
  roomSummary: string;
  coohomDesignId: string;
  fetchedAt: Date;
}

/**
 * Calculated mandatory charge
 */
export interface MandatoryChargeData {
  code: string;
  name: string;
  amount: number;
  calculationMethod: string;
  calculationDetails: string;
  description: string;
}

/**
 * Selected addon
 */
export interface SelectedAddonData {
  code: string;
  name: string;
  amount: number;
  description: string;
  selectedAt: Date;
}

/**
 * Order charges breakdown
 */
export interface OrderChargesData {
  proposalValue: number;
  mandatoryCharges: MandatoryChargeData[];
  mandatoryTotal: number;
  selectedAddons: SelectedAddonData[];
  addonsTotal: number;
  grandTotal: number;
  calculatedAt: Date;
  confirmedAt?: Date;
}

@Schema({
  timestamps: true,
  collection: 'design_orders',
})
export class DesignOrder {
  @Prop({ required: true, unique: true })
  orderId: string;

  @Prop({ required: true })
  customerId: string;

  @Prop({ required: true })
  customerEmail: string;

  @Prop({ required: true })
  projectId: string;

  @Prop({ default: DesignOrderStatus.CREATED })
  status: DesignOrderStatus;

  @Prop()
  designId?: string;

  @Prop()
  designLink?: string;

  @Prop()
  clewId?: string;

  @Prop()
  prototypeRoomId?: string;

  @Prop({ type: Object, default: {} })
  designData: any;

  @Prop({ type: [Object], default: [] })
  orderItems: any[];

  @Prop({ type: Number, default: 0 })
  totalAmount: number;

  @Prop({ type: Number, default: 0 })
  totalPaidAmount: number;

  @Prop({ type: String, enum: PaymentStage })
  currentPaymentStage?: PaymentStage;

  @Prop({ type: [Object], default: [] })
  paymentStages: PaymentStageInfo[];

  @Prop({ type: Object })
  paymentConfiguration: {
    bookingPercentage: number;
    processingPercentage: number;
    preDeliveryPercentage: number;
    completionPercentage: number;
  };

  @Prop({ type: Date })
  lastPaymentAttemptAt?: Date;

  @Prop({ type: Number, default: 0 })
  totalPaymentAttempts: number;

  /**
   * Flat information from Coohom API
   */
  @Prop({ type: Object })
  flatInfo?: FlatInfoData;

  /**
   * Order charges breakdown
   */
  @Prop({ type: Object })
  charges?: OrderChargesData;

  /**
   * Customer notes added during order confirmation
   */
  @Prop()
  customerNotes?: string;

  @Prop({ default: false })
  isArchived: boolean;

  @Prop({ type: Date })
  createdAt?: Date;

  @Prop({ type: Date })
  updatedAt?: Date;
}

export const DesignOrderSchema = SchemaFactory.createForClass(DesignOrder);
