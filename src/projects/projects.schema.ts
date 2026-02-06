import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { ResidenceType } from '../residence-types/residence-types.schema';
import { RoomType } from '../room-types/room-types.schema';
import { Theme } from '../themes/themes.schema';
import { Design } from '../designs/designs.schema';

export type ProjectDocument = Document & Project;

/**
 * ProjectSelection represents a specific combination of residence type, room type, theme, and design
 * that is used within a project
 */
export interface ProjectSelection {
  residenceType: string;
  roomType: string;
  theme: string;
  design: string;
}

// Create schema manually to prevent subdocument _id generation
const ProjectSelectionSchema = new MongooseSchema({
  residenceType: { type: MongooseSchema.Types.ObjectId, ref: 'ResidenceType', required: true },
  roomType: { type: MongooseSchema.Types.ObjectId, ref: 'RoomType', required: true },
  theme: { type: MongooseSchema.Types.ObjectId, ref: 'Theme', required: true },
  design: { type: MongooseSchema.Types.ObjectId, ref: 'Design', required: true }
}, { _id: false }); // This prevents MongoDB from adding _id to each element

@Schema({ timestamps: true })
export class Project {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  thumbnail: string;

  @Prop({ type: [ProjectSelectionSchema], required: true })
  selections: ProjectSelection[];

  @Prop({ default: false })
  archive: boolean;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);

// Add indexes for query performance
ProjectSchema.index({ archive: 1 });
ProjectSchema.index({ createdAt: -1 });
ProjectSchema.index({ name: 1 });
ProjectSchema.index({ archive: 1, createdAt: -1 }); // Compound index for common queries
