import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { Category } from '../../categories/categories.schema';
import { SubCategory } from '../../sub-categories/sub-categories.schema';
import { Country } from '../../locations/schemas/country.schema';
import { State } from '../../locations/schemas/state.schema';
import { City } from '../../locations/schemas/city.schema';
import { Project, ProjectDocument } from '../../projects/projects.schema';

export type KioskDocument = Document & Kiosk;

@Schema({ timestamps: true })
export class Kiosk {
  @Prop({ required: true })
  keycloakId: string;

  @Prop()
  description: string;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'Country' })
  country: Country | string | number;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'State' })
  state: State | string | number;

  @Prop({ type: MongooseSchema.Types.Mixed, ref: 'City' })
  city: City | string | number;

  @Prop()
  address: string;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Project' }] })
  projects: (Project | string)[];
}

export const KioskSchema = SchemaFactory.createForClass(Kiosk);
