import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'cities' })
export class City extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  state_id: string;

  @Prop()
  state_code: string;

  @Prop()
  state_name: string;

  @Prop({ required: true })
  country_id: string;

  @Prop()
  country_code: string;

  @Prop()
  country_name: string;

  @Prop()
  latitude: number;

  @Prop()
  longitude: number;

  @Prop()
  wikiDataId: string;
}

export const CitySchema = SchemaFactory.createForClass(City);
