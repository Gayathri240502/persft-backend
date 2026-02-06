import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

@Schema({ timestamps: true, collection: 'states' })
export class State extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  country_id: string;

  @Prop()
  country_code: string;

  @Prop()
  country_name: string;

  @Prop()
  state_code: string;

  @Prop()
  type: string;

  @Prop()
  latitude: number;

  @Prop()
  longitude: number;
}

export const StateSchema = SchemaFactory.createForClass(State);
