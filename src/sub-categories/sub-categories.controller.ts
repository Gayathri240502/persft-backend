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
import { SubCategoriesService } from './sub-categories.service';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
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

@Controller('api/v1/sub-categories')
@ApiTags('sub-categories')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin'] }) // Only admin users can access these endpoints
export class SubCategoriesController {
  constructor(private readonly subCategoriesService: SubCategoriesService) { }

  /**
   * Create a new sub-category
   * @param createSubCategoryDto The sub-category data
   * @returns The created sub-category
   */
  @Post()
  @ApiOperation({ summary: 'Create a new sub-category' })
  @ApiBody({ type: CreateSubCategoryDto, description: 'Sub-category data' })
  @ApiResponse({ status: 201, description: 'The sub-category has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createSubCategoryDto: CreateSubCategoryDto) {
    return this.subCategoriesService.create(createSubCategoryDto);
  }

  /**
   * Get all sub-categories with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @param categoryId Optional category ID for filtering
   * @returns Paginated list of sub-categories and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all sub-categories with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiQuery({ name: 'categoryId', required: false, description: 'Filter by parent category ID' })
  @ApiResponse({ status: 200, description: 'Returns a list of sub-categories with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.subCategoriesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
      categoryId,
    );
  }

  /**
   * Get categories for dropdown selection in the frontend
   * @returns List of categories with id and name
   */
  @Get('categories-selection')
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get categories for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of categories with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getCategoriesForSelection() {
    return this.subCategoriesService.getCategoriesForSelection();
  }

  /**
   * Get attribute groups for dropdown selection in the frontend
   * @returns List of attribute groups with id and name
   */
  @Get('attribute-groups-selection')
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get attribute groups for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of attribute groups with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getAttributeGroupsForSelection() {
    return this.subCategoriesService.getAttributeGroupsForSelection();
  }

  /**
   * Get a sub-category by ID
   * @param id The ID of the sub-category
   * @returns The sub-category if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a sub-category by ID' })
  @ApiParam({ name: 'id', description: 'Sub-category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the sub-category with the specified ID' })
  @ApiResponse({ status: 404, description: 'Sub-category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.subCategoriesService.findOne(id);
  }

  /**
   * Update a sub-category by ID
   * @param id The ID of the sub-category to update
   * @param updateSubCategoryDto The data to update
   * @returns The updated sub-category
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a sub-category' })
  @ApiParam({ name: 'id', description: 'Sub-category ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateSubCategoryDto, description: 'Updated sub-category data' })
  @ApiResponse({ status: 200, description: 'The sub-category has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Sub-category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateSubCategoryDto: UpdateSubCategoryDto,
  ) {
    return this.subCategoriesService.update(id, updateSubCategoryDto);
  }

  /**
   * Soft delete a sub-category by ID
   * @param id The ID of the sub-category to delete
   * @returns The deleted sub-category
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a sub-category (archive)' })
  @ApiParam({ name: 'id', description: 'Sub-category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The sub-category has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Sub-category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.subCategoriesService.remove(id);
  }
}
