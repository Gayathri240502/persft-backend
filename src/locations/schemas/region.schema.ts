import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'regions' })
export class Region extends Document {
  @Prop({ required: true })
  name: string;

  @Prop()
  wikiDataId: string;
}

export const RegionSchema = SchemaFactory.createForClass(Region);
