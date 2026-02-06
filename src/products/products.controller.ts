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
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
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

@Controller('api/v1/products')
@ApiTags('products')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin'] }) // Only admin users can access these endpoints
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }

  /**
   * Create a new product
   * @param createProductDto Product data
   * @returns The created product
   */
  @Post()
  @ApiOperation({ summary: 'Create a new product' })
  @ApiBody({ type: CreateProductDto, description: 'Product data' })
  @ApiResponse({ status: 201, description: 'The product has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  /**
   * Get all products with pagination, sorting, and filtering
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name, sku, brand, or model
   * @param categoryId Filter by category ID
   * @param subCategoryId Filter by subcategory ID
   * @returns Products with pagination metadata
   */
  @Get()
  @ApiOperation({ summary: 'Get all products with pagination, sorting, and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for name, SKU, brand, or model' })
  @ApiQuery({ name: 'categoryId', required: false, description: 'Filter by category ID' })
  @ApiQuery({ name: 'subCategoryId', required: false, description: 'Filter by subcategory ID' })
  @ApiResponse({ status: 200, description: 'Returns a list of products with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('sortField', new DefaultValuePipe('createdAt')) sortField: string,
    @Query('sortOrder', new DefaultValuePipe('desc')) sortOrder: string,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('subCategoryId') subCategoryId?: string,
  ) {
    return this.productsService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      search,
      categoryId,
      subCategoryId,
    );
  }

  /**
   * Get a specific product by ID
   * @param id Product ID
   * @returns The product
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific product by ID' })
  @ApiParam({ name: 'id', description: 'Product ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the product with the specified ID' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  /**
   * Get categories for dropdown selection
   * @returns List of categories with id and name
   */
  @Get('dropdowns/categories')
  @ApiOperation({ summary: 'Get categories for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of categories with ID and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getCategoriesForSelection() {
    return this.productsService.getCategoriesForSelection();
  }

  /**
   * Get subcategories for a specific category
   * @param categoryId The category ID
   * @returns List of subcategories with id and name
   */
  @Get('dropdowns/subcategories/:categoryId')
  @ApiOperation({ summary: 'Get subcategories for a specific category' })
  @ApiParam({ name: 'categoryId', description: 'Category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns a list of subcategories with ID and name for dropdowns' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getSubCategoriesForSelection(@Param('categoryId') categoryId: string) {
    return this.productsService.getSubCategoriesForSelection(categoryId);
  }

  /**
   * Get work groups for dropdown selection
   * @returns List of work groups with id and name
   */
  @Get('dropdowns/work-groups')
  @ApiOperation({ summary: 'Get work groups for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of work groups with ID and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getWorkGroupsForSelection() {
    return this.productsService.getWorkGroupsForSelection();
  }

  /**
   * Get work tasks for a specific work group
   * @param workGroupId The work group ID
   * @returns List of work tasks with id and name
   */
  @Get('dropdowns/work-tasks/:workGroupId')
  @ApiOperation({ summary: 'Get work tasks for a specific work group' })
  @ApiParam({ name: 'workGroupId', description: 'Work group ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns a list of work tasks with ID and name for dropdowns' })
  @ApiResponse({ status: 404, description: 'Work group not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getWorkTasksForSelection(@Param('workGroupId') workGroupId: string) {
    return this.productsService.getWorkTasksForSelection(workGroupId);
  }

  /**
   * Get attributes information for a subcategory
   * @param subCategoryId The subcategory ID
   * @returns Attributes information organized by attribute groups
   */
  @Get('attributes/:subCategoryId')
  @ApiOperation({ summary: 'Get attributes information for a subcategory' })
  @ApiParam({ name: 'subCategoryId', description: 'Subcategory ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns attributes information organized by attribute groups' })
  @ApiResponse({ status: 404, description: 'Subcategory not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getAttributesForSubCategory(@Param('subCategoryId') subCategoryId: string) {
    return this.productsService.getAttributesForSubCategory(subCategoryId);
  }

  /**
   * Update a product
   * @param id Product ID
   * @param updateProductDto Updated product data
   * @returns The updated product
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a product' })
  @ApiParam({ name: 'id', description: 'Product ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateProductDto, description: 'Updated product data' })
  @ApiResponse({ status: 200, description: 'The product has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, updateProductDto);
  }

  /**
   * Soft delete a product
   * @param id Product ID
   * @returns The deleted product
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a product (archive)' })
  @ApiParam({ name: 'id', description: 'Product ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The product has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
