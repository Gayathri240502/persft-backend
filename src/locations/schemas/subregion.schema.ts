import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'subregions' })
export class Subregion extends Document {
  @Prop({ required: true })
  name: string;

  @Prop()
  region_id: string;

  @Prop()
  region: string;
  
  @Prop()
  wikiDataId: string;
}

export const SubregionSchema = SchemaFactory.createForClass(Subregion);
