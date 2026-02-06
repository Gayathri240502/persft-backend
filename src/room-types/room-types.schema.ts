import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { ResidenceType } from '../residence-types/residence-types.schema';

export type RoomTypeDocument = Document & RoomType;

@Schema({ timestamps: true })
export class RoomType {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'ResidenceType' }],
    required: true,
  })
  residenceTypes: ResidenceType[];

  @Prop({ default: false })
  archive: boolean;
}

export const RoomTypeSchema = SchemaFactory.createForClass(RoomType);
