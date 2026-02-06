import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'countries' })
export class Country extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  iso2: string;

  @Prop({ required: true, unique: true })
  iso3: string;

  @Prop()
  numeric_code: string;

  @Prop()
  phone_code: string;

  @Prop()
  capital: string;

  @Prop()
  currency: string;

  @Prop()
  currency_name: string;

  @Prop()
  currency_symbol: string;

  @Prop()
  tld: string;

  @Prop()
  native: string;

  @Prop()
  region: string;

  @Prop()
  subregion: string;

  @Prop()
  latitude: number;

  @Prop()
  longitude: number;

  @Prop()
  emoji: string;

  @Prop()
  emojiU: string;
}

export const CountrySchema = SchemaFactory.createForClass(Country);
