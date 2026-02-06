import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KiosksService } from './kiosks.service';
import { KiosksController } from './kiosks.controller';
import { Kiosk, KioskSchema } from './schemas/kiosk.schema';
import { UserModule } from '../users/users.module';
import { Project, ProjectSchema } from '../projects/projects.schema';
import { Country, CountrySchema } from '../locations/schemas/country.schema';
import { State, StateSchema } from '../locations/schemas/state.schema';
import { City, CitySchema } from '../locations/schemas/city.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Kiosk.name, schema: KioskSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Country.name, schema: CountrySchema },
      { name: State.name, schema: StateSchema },
      { name: City.name, schema: CitySchema },
    ]),
    UserModule,
  ],
  controllers: [KiosksController],
  providers: [KiosksService],
  exports: [KiosksService],
})
export class KiosksModule {}
