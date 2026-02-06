import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { RoomType } from '../room-types/room-types.schema';

export type ThemeDocument = Document & Theme;

@Schema({ timestamps: true })
export class Theme {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'RoomType' }],
    required: true,
  })
  roomTypes: RoomType[];

  @Prop({ default: false })
  archive: boolean;
}

export const ThemeSchema = SchemaFactory.createForClass(Theme);
