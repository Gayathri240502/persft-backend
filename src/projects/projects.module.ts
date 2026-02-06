import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DesignsModule } from '../designs/designs.module';
import { ResidenceTypesModule } from '../residence-types/residence-types.module';
import { RoomTypesModule } from '../room-types/room-types.module';
import { ThemesModule } from '../themes/themes.module';
import { ProjectsController } from './projects.controller';
import { Project, ProjectSchema } from './projects.schema';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Project.name, schema: ProjectSchema },
    ]),
    ResidenceTypesModule, // Import to use ResidenceTypesService
    RoomTypesModule, // Import to use RoomTypesService
    ThemesModule, // Import to use ThemesService
    DesignsModule, // Import to use DesignsService
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService], // Export service for use in other modules if needed
})
export class ProjectsModule {}
