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
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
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

@Controller('api/v1/categories')
@ApiTags('categories')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin'] }) // Only admin users can access these endpoints
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) { }

  /**
   * Create a new category
   * @param createCategoryDto The category data
   * @returns The created category
   */
  @Post()
  @ApiOperation({ summary: 'Create a new category' })
  @ApiBody({ type: CreateCategoryDto, description: 'Category data' })
  @ApiResponse({ status: 201, description: 'The category has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  /**
   * Get all categories with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of categories and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all categories with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of categories with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.categoriesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a category by ID
   * @param id The ID of the category
   * @returns The category if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a category by ID' })
  @ApiParam({ name: 'id', description: 'Category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the category with the specified ID' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  /**
   * Update a category by ID
   * @param id The ID of the category to update
   * @param updateCategoryDto The data to update
   * @returns The updated category
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a category' })
  @ApiParam({ name: 'id', description: 'Category ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateCategoryDto, description: 'Updated category data' })
  @ApiResponse({ status: 200, description: 'The category has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  /**
   * Soft delete a category by ID
   * @param id The ID of the category to delete
   * @returns The deleted category
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a category (archive)' })
  @ApiParam({ name: 'id', description: 'Category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The category has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
