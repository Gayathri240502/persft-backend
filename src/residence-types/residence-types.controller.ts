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
import { ResidenceTypesService } from './residence-types.service';
import { CreateResidenceTypeDto } from './dto/create-residence-type.dto';
import { UpdateResidenceTypeDto } from './dto/update-residence-type.dto';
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

@Controller('api/v1/residence-types')
@ApiTags('residence-types')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:designer'] }) // Only admin and designer users can access these endpoints
export class ResidenceTypesController {
  constructor(private readonly residenceTypesService: ResidenceTypesService) { }

  /**
   * Create a new residence type
   * @param createResidenceTypeDto The residence type data
   * @returns The created residence type
   */
  @Post()
  @ApiOperation({ summary: 'Create a new residence type' })
  @ApiBody({ type: CreateResidenceTypeDto, description: 'Residence type data' })
  @ApiResponse({ status: 201, description: 'The residence type has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createResidenceTypeDto: CreateResidenceTypeDto) {
    return this.residenceTypesService.create(createResidenceTypeDto);
  }

  /**
   * Get all residence types with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of residence types and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all residence types with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of residence types with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.residenceTypesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a list of all residence types (id and name only) for dropdown selection
   * @returns List of residence types with id and name only
   */
  @Get('selection')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get residence types for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of residence types with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAllForSelection() {
    return this.residenceTypesService.findAllForSelection();
  }

  /**
   * Get a residence type by ID
   * @param id The ID of the residence type
   * @returns The residence type if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a residence type by ID' })
  @ApiParam({ name: 'id', description: 'Residence type ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the residence type with the specified ID' })
  @ApiResponse({ status: 404, description: 'Residence type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.residenceTypesService.findOne(id);
  }

  /**
   * Update a residence type by ID
   * @param id The ID of the residence type to update
   * @param updateResidenceTypeDto The data to update
   * @returns The updated residence type
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a residence type' })
  @ApiParam({ name: 'id', description: 'Residence type ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateResidenceTypeDto, description: 'Updated residence type data' })
  @ApiResponse({ status: 200, description: 'The residence type has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Residence type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateResidenceTypeDto: UpdateResidenceTypeDto,
  ) {
    return this.residenceTypesService.update(id, updateResidenceTypeDto);
  }

  /**
   * Soft delete a residence type by ID
   * @param id The ID of the residence type to delete
   * @returns The deleted residence type
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a residence type (archive)' })
  @ApiParam({ name: 'id', description: 'Residence type ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The residence type has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Residence type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.residenceTypesService.remove(id);
  }
}
