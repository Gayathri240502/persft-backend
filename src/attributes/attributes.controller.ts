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
import { AttributesService } from './attributes.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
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

@Controller('api/v1/attributes')
@ApiTags('attributes')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:designer'] }) // Only admin and designer users can access these endpoints
export class AttributesController {
  constructor(private readonly attributesService: AttributesService) { }

  /**
   * Create a new attribute
   * @param createAttributeDto The attribute data
   * @returns The created attribute
   */
  @Post()
  @ApiOperation({ summary: 'Create a new attribute' })
  @ApiBody({ type: CreateAttributeDto, description: 'Attribute data' })
  @ApiResponse({ status: 201, description: 'The attribute has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createAttributeDto: CreateAttributeDto) {
    return this.attributesService.create(createAttributeDto);
  }

  /**
   * Get all attributes with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of attributes and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all attributes with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of attributes with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.attributesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get all attribute types for dropdown selection
   * @returns Array of attribute types with value and label
   */
  @Get('types')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get attribute types for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of attribute types with value and label for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  getAttributeTypes() {
    return this.attributesService.getAttributeTypes();
  }

  /**
   * Get an attribute by ID
   * @param id The ID of the attribute
   * @returns The attribute if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get an attribute by ID' })
  @ApiParam({ name: 'id', description: 'Attribute ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the attribute with the specified ID' })
  @ApiResponse({ status: 404, description: 'Attribute not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.attributesService.findOne(id);
  }

  /**
   * Update an attribute by ID
   * @param id The ID of the attribute to update
   * @param updateAttributeDto The data to update
   * @returns The updated attribute
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update an attribute' })
  @ApiParam({ name: 'id', description: 'Attribute ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateAttributeDto, description: 'Updated attribute data' })
  @ApiResponse({ status: 200, description: 'The attribute has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Attribute not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateAttributeDto: UpdateAttributeDto,
  ) {
    return this.attributesService.update(id, updateAttributeDto);
  }

  /**
   * Soft delete an attribute by ID
   * @param id The ID of the attribute to delete
   * @returns The deleted attribute
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete an attribute (archive)' })
  @ApiParam({ name: 'id', description: 'Attribute ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The attribute has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Attribute not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.attributesService.remove(id);
  }
}
