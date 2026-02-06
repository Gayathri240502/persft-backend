import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type MenuDocument = Document & Menu;

@Schema({ timestamps: true })
export class Menu {
  @Prop({ required: true })
  name: string;

  @Prop({ required: false })
  pathname: string; // Optional for categories

  @Prop({ required: true, min: 0 })
  order: number;

  @Prop()
  image: string; // SVG tag as string

  @Prop({ type: [String], required: true })
  roles: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Menu', default: null })
  parentId: string; // Reference to parent menu item, null for top-level items

  @Prop({ default: false })
  isCategory: boolean; // Flag to indicate if this is a category
}

export const MenuSchema = SchemaFactory.createForClass(Menu);
