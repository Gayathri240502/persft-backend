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
import { AttributeGroupsService } from './attribute-groups.service';
import { CreateAttributeGroupDto } from './dto/create-attribute-group.dto';
import { UpdateAttributeGroupDto } from './dto/update-attribute-group.dto';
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

@Controller('api/v1/attribute-groups')
@ApiTags('attribute-groups')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:designer'] }) // Only admin and designer users can access these endpoints
export class AttributeGroupsController {
  constructor(private readonly attributeGroupsService: AttributeGroupsService) { }

  /**
   * Create a new attribute group
   * @param createAttributeGroupDto The attribute group data
   * @returns The created attribute group
   */
  @Post()
  @ApiOperation({ summary: 'Create a new attribute group' })
  @ApiBody({ type: CreateAttributeGroupDto, description: 'Attribute group data' })
  @ApiResponse({ status: 201, description: 'The attribute group has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createAttributeGroupDto: CreateAttributeGroupDto) {
    return this.attributeGroupsService.create(createAttributeGroupDto);
  }

  /**
   * Get all attribute groups with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of attribute groups and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all attribute groups with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of attribute groups with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.attributeGroupsService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a list of attributes for selection (id and name)
   * @returns List of attributes with id and name
   */
  @Get('attributes-selection')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get attributes for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of attributes with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getAttributesForSelection() {
    return this.attributeGroupsService.getAttributesForSelection();
  }

  /**
   * Get an attribute group by ID
   * @param id The ID of the attribute group
   * @returns The attribute group if found
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get an attribute group by ID' })
  @ApiParam({ name: 'id', description: 'Attribute group ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the attribute group with the specified ID' })
  @ApiResponse({ status: 404, description: 'Attribute group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.attributeGroupsService.findOne(id);
  }

  /**
   * Update an attribute group by ID
   * @param id The ID of the attribute group to update
   * @param updateAttributeGroupDto The data to update
   * @returns The updated attribute group
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update an attribute group' })
  @ApiParam({ name: 'id', description: 'Attribute group ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateAttributeGroupDto, description: 'Updated attribute group data' })
  @ApiResponse({ status: 200, description: 'The attribute group has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Attribute group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateAttributeGroupDto: UpdateAttributeGroupDto,
  ) {
    return this.attributeGroupsService.update(id, updateAttributeGroupDto);
  }

  /**
   * Soft delete an attribute group by ID
   * @param id The ID of the attribute group to delete
   * @returns The deleted attribute group
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete an attribute group (archive)' })
  @ApiParam({ name: 'id', description: 'Attribute group ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The attribute group has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Attribute group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.attributeGroupsService.remove(id);
  }
}
