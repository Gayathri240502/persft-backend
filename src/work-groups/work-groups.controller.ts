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
import { WorkGroupsService } from './work-groups.service';
import { CreateWorkGroupDto } from './dto/create-work-group.dto';
import { UpdateWorkGroupDto } from './dto/update-work-group.dto';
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

@Controller('api/v1/work-groups')
@ApiTags('work-groups')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:project_manager'] })
export class WorkGroupsController {
  constructor(private readonly workGroupsService: WorkGroupsService) { }

  /**
   * Create a new work group
   * @param createWorkGroupDto The work group data
   * @returns The created work group
   */
  @Post()
  @ApiOperation({ summary: 'Create a new work group' })
  @ApiBody({ type: CreateWorkGroupDto, description: 'Work group data' })
  @ApiResponse({ status: 201, description: 'The work group has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createWorkGroupDto: CreateWorkGroupDto) {
    return this.workGroupsService.create(createWorkGroupDto);
  }

  /**
   * Get all work groups with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of work groups and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get all work groups with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of work groups with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.workGroupsService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a work group by ID
   * @param id The ID of the work group
   * @returns The work group if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })

  @ApiOperation({ summary: 'Get a work group by ID' })
  @ApiParam({ name: 'id', description: 'Work group ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the work group with the specified ID' })
  @ApiResponse({ status: 404, description: 'Work group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.workGroupsService.findOne(id);
  }

  /**
   * Update a work group by ID
   * @param id The ID of the work group to update
   * @param updateWorkGroupDto The data to update
   * @returns The updated work group
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a work group' })
  @ApiParam({ name: 'id', description: 'Work group ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateWorkGroupDto, description: 'Updated work group data' })
  @ApiResponse({ status: 200, description: 'The work group has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Work group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateWorkGroupDto: UpdateWorkGroupDto,
  ) {
    return this.workGroupsService.update(id, updateWorkGroupDto);
  }

  /**
   * Soft delete a work group by ID
   * @param id The ID of the work group to delete
   * @returns The deleted work group
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a work group (archive)' })
  @ApiParam({ name: 'id', description: 'Work group ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The work group has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Work group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.workGroupsService.remove(id);
  }
}
