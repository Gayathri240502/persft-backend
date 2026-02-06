import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { WorkTasksService } from './work-tasks.service';
import { CreateWorkTaskDto } from './dto/create-work-task.dto';
import { UpdateWorkTaskDto } from './dto/update-work-task.dto';
import { Roles } from 'nest-keycloak-connect';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@Controller('api/v1/work-tasks')
@ApiTags('work-tasks')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:vendor'] })
export class WorkTasksController {
  constructor(private readonly workTasksService: WorkTasksService) { }

  /**
   * Create a new work task
   * @param createWorkTaskDto The work task data
   * @returns The created work task
   */
  @Post()
  @ApiOperation({ summary: 'Create a new work task' })
  @ApiBody({ type: CreateWorkTaskDto, description: 'Work task data' })
  @ApiResponse({ status: 201, description: 'The work task has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createWorkTaskDto: CreateWorkTaskDto) {
    return this.workTasksService.create(createWorkTaskDto);
  }

  /**
   * Get all work tasks with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @param workGroupId Optional work group ID for filtering
   * @returns Paginated list of work tasks and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get all work tasks with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiQuery({ name: 'workGroupId', required: false, description: 'Filter by parent work group ID' })
  @ApiResponse({ status: 200, description: 'Returns a list of work tasks with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
    @Query('workGroupId') workGroupId?: string,
  ) {
    return this.workTasksService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
      workGroupId,
    );
  }

  /**
   * Get work groups for dropdown selection in the frontend
   * @returns List of work groups with id and name
   */
  @Get('work-groups-selection')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get work groups for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of work groups with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getWorkGroupsForSelection() {
    return this.workTasksService.getWorkGroupsForSelection();
  }

  /**
   * Get a work task by ID
   * @param id The ID of the work task
   * @returns The work task if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get a work task by ID' })
  @ApiParam({ name: 'id', description: 'Work task ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the work task with the specified ID' })
  @ApiResponse({ status: 404, description: 'Work task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.workTasksService.findOne(id);
  }

  /**
   * Update a work task by ID
   * @param id The ID of the work task to update
   * @param updateWorkTaskDto The data to update
   * @returns The updated work task
   */
  @Put(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Update a work task' })
  @ApiParam({ name: 'id', description: 'Work task ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateWorkTaskDto, description: 'Updated work task data' })
  @ApiResponse({ status: 200, description: 'The work task has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Work task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateWorkTaskDto: UpdateWorkTaskDto,
  ) {
    return this.workTasksService.update(id, updateWorkTaskDto);
  }

  /**
   * Soft delete a work task by ID
   * @param id The ID of the work task to delete
   * @returns The deleted work task
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a work task (archive)' })
  @ApiParam({ name: 'id', description: 'Work task ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The work task has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Work task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.workTasksService.remove(id);
  }
}
