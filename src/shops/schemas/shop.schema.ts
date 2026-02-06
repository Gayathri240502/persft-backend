import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Category } from '../../categories/categories.schema';
import { SubCategory } from '../../sub-categories/sub-categories.schema';
import { Country } from '../../locations/schemas/country.schema';
import { State } from '../../locations/schemas/state.schema';
import { City } from '../../locations/schemas/city.schema';

export type ShopDocument = Document & Shop;

@Schema({ timestamps: true })
export class Shop extends Document {
  @Prop({ required: true, unique: true, type: String })
  keycloakId: string;

  @Prop({ type: String })
  ownerName: string;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'Country' })
  country: Country | string | number;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'State' })
  state: State | string | number;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'City' })
  city: City | string | number;

  @Prop({ type: String })
  address: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category' })
  category: Category | string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'SubCategory' })
  subCategory: SubCategory | string;
}

export const ShopSchema = SchemaFactory.createForClass(Shop);
