import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  HttpStatus,
} from '@nestjs/common';
import { DesignsService } from './designs.service';
import { CreateDesignDto } from './dto/create-design.dto';
import { UpdateDesignDto } from './dto/update-design.dto';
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

@Controller('api/v1/designs')
@ApiTags('designs')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:designer', 'realm:vendor'] })
export class DesignsController {
  constructor(private readonly designsService: DesignsService) { }

  /**
   * Create a new design
   * @param createDesignDto The design data
   * @returns The created design
   */
  @Post()
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Create a new design' })
  @ApiBody({ type: CreateDesignDto, description: 'Design data' })
  @ApiResponse({ status: 201, description: 'The design has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createDesignDto: CreateDesignDto) {
    return this.designsService.create(createDesignDto);
  }

  /**
   * Get all designs with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of designs and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all designs with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of designs with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.designsService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a hierarchical structure of residence types, room types, and themes for selection
   * @returns The hierarchical structure of available selections
   */
  @Get('selection-tree')
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({
    summary: 'Get hierarchical selection tree',
    description: 'Returns a hierarchical structure of residence types, room types, and themes for selection'
  })
  @ApiResponse({ status: 200, description: 'Returns the hierarchical structure of available selections' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getSelectionTree() {
    return this.designsService.getSelectionTree();
  }

  /**
   * Get a design by ID
   * @param id The ID of the design
   * @returns The design if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a design by ID' })
  @ApiParam({ name: 'id', description: 'Design ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the design with the specified ID' })
  @ApiResponse({ status: 404, description: 'Design not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.designsService.findOne(id);
  }

  /**
   * Update a design by ID
   * @param id The ID of the design to update
   * @param updateDesignDto The data to update
   * @returns The updated design
   */
  @Put(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Update a design' })
  @ApiParam({ name: 'id', description: 'Design ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateDesignDto, description: 'Updated design data' })
  @ApiResponse({ status: 200, description: 'The design has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Design not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateDesignDto: UpdateDesignDto,
  ) {
    return this.designsService.update(id, updateDesignDto);
  }

  /**
   * Soft delete a design by ID
   * @param id The ID of the design to delete
   * @returns The deleted design
   */
  @Delete(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Soft delete a design (archive)' })
  @ApiParam({ name: 'id', description: 'Design ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The design has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Design not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.designsService.remove(id);
  }
}
