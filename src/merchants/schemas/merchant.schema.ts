import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Category } from '../../categories/categories.schema';
import { SubCategory } from '../../sub-categories/sub-categories.schema';

export type MerchantDocument = Document & Merchant;

@Schema({ timestamps: true })
export class Merchant extends Document {
  @Prop({ required: true, unique: true, type: String })
  keycloakId: string;

  @Prop({ required: true, type: String })
  businessName: string;

  @Prop({ type: String })
  address: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Category',
  })
  category: Category | string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'SubCategory',
  })
  subCategory: SubCategory | string;

  @Prop({ type: String })
  pincode: string;

  @Prop({ type: String })
  state: string;

  @Prop({ type: String })
  country: string;

  @Prop({ type: String })
  typeOfEntity: string;

  @Prop({ required: true, type: String })
  panNumber: string;

  @Prop({ required: true, type: String })
  gstNumber: string;

  @Prop({
    type: {
      name: { type: String },
      mobile: { type: String },
      email: { type: String },
    },
  })
  authorizedSignatory: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @Prop({
    type: {
      name: { type: String },
      mobile: { type: String },
      email: { type: String },
    },
  })
  accountsContact: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @Prop({
    type: {
      name: { type: String },
      mobile: { type: String },
      email: { type: String },
    },
  })
  deliveryContact: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @Prop({
    type: {
      bankName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
      accountHolderName: { type: String },
      branch: { type: String },
    },
  })
  bankAccountDetails: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    branch?: string;
  };

  @Prop({ type: Number, default: 0 })
  gstPercentage: number;

  @Prop({ type: Number, default: 0 })
  otherTaxes: number;

  @Prop({ type: Number, default: 0 })
  packagingCharges: number;

  @Prop({ type: Number, default: 0 })
  insuranceCharges: number;

  @Prop({ type: Number, default: 0 })
  deliveryCharges: number;

  @Prop({ type: Number, default: 0 })
  installationCharges: number;
}

export const MerchantSchema = SchemaFactory.createForClass(Merchant);
