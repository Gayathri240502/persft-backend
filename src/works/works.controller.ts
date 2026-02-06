import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WorksService } from './works.service';
import { CreateWorksDto } from './dto/create-works.dto';
import { UpdateWorksDto } from './dto/update-works.dto';
import { Roles } from 'nest-keycloak-connect';

@Controller('api/v1/works')
@Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:support', 'realm:vendor'] }) // Only admin, project manager, support and vendor users can access these endpoints
export class WorksController {
  constructor(private readonly worksService: WorksService) { }

  /**
   * Create a new works record (only one can exist at a time)
   * @param createWorksDto The works data
   * @returns The created works record
   */
  @Post()
  async create(@Body() createWorksDto: CreateWorksDto) {
    return this.worksService.create(createWorksDto);
  }

  /**
   * Get the current works record
   * @returns The works record if found
   */
  @Get()
  async findCurrent() {
    return this.worksService.findCurrent();
  }

  /**
   * Get all work groups and their tasks for selection
   * @returns Hierarchical structure of work groups and tasks
   */
  @Get('work-groups-tasks')
  async getWorkGroupsAndTasks() {
    return this.worksService.getWorkGroupsAndTasks();
  }

  /**
   * Update the current works record
   * @param updateWorksDto The data to update
   * @returns The updated works record
   */
  @Put()
  async update(@Body() updateWorksDto: UpdateWorksDto) {
    return this.worksService.update(updateWorksDto);
  }

  /**
   * Soft delete (archive) the current works record
   * @returns The deleted works record
   */
  @Delete()
  @HttpCode(HttpStatus.OK)
  async remove() {
    return this.worksService.remove();
  }
}
