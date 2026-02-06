import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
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

@Controller('api/v1/projects')
@ApiTags('projects')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:designer', 'realm:support'] }) // Only admin, project manager, finance, designer and support users can access these endpoints
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) { }

  /**
   * Create a new project
   * @param createProjectDto Project data with selections
   * @returns The created project
   */
  @Post()
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Create a new project' })
  @ApiBody({ type: CreateProjectDto, description: 'Project data with selections' })
  @ApiResponse({ status: 201, description: 'The project has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createProjectDto: CreateProjectDto) {
    return this.projectsService.create(createProjectDto);
  }

  /**
   * Get all projects with pagination, sorting, and filtering
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name or description
   * @returns Projects with pagination metadata
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get all projects with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of projects with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('sortField', new DefaultValuePipe('createdAt')) sortField: string,
    @Query('sortOrder', new DefaultValuePipe('desc')) sortOrder: string,
    @Query('search') search?: string,
  ) {
    return this.projectsService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      search,
    );
  }

  /**
   * Get a specific project by ID
   * @param id Project ID
   * @returns The project
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get a project by ID' })
  @ApiParam({ name: 'id', description: 'Project ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the project with the specified ID' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  /**
   * Get all available options for project selections in a hierarchical structure
   * @returns Hierarchical structure of selection options
   */
  @Get('selection-options/hierarchy')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({
    summary: 'Get hierarchical selection options',
    description: 'Returns all available options for project selections in a hierarchical structure'
  })
  @ApiResponse({ status: 200, description: 'Returns a hierarchical structure of available selection options' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getSelectionOptions() {
    return this.projectsService.getSelectionOptions();
  }

  /**
   * Update a project
   * @param id Project ID
   * @param updateProjectDto Updated project data
   * @returns The updated project
   */
  @Patch(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Update a project' })
  @ApiParam({ name: 'id', description: 'Project ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateProjectDto, description: 'Updated project data' })
  @ApiResponse({ status: 200, description: 'The project has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(id, updateProjectDto);
  }

  /**
   * Soft delete a project
   * @param id Project ID
   * @returns The deleted project
   */
  @Delete(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Soft delete a project (archive)' })
  @ApiParam({ name: 'id', description: 'Project ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The project has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }
}
