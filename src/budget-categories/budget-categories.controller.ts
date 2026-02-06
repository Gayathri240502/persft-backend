import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { BudgetCategoriesService } from './budget-categories.service';
import { CreateBudgetCategoryDto } from './dto/create-budget-category.dto';
import { UpdateBudgetCategoryDto } from './dto/update-budget-category.dto';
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

@Controller('api/v1/budget-categories')
@ApiTags('budget-categories')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:finance', 'realm:project_manager'] })
export class BudgetCategoriesController {
  constructor(private readonly budgetCategoriesService: BudgetCategoriesService) { }

  /**
   * Create a new budget category
   * @param createBudgetCategoryDto The budget category data
   * @returns The created budget category
   */
  @Post()
  @ApiOperation({ summary: 'Create a new budget category' })
  @ApiBody({ type: CreateBudgetCategoryDto, description: 'Budget category data' })
  @ApiResponse({ status: 201, description: 'The budget category has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createBudgetCategoryDto: CreateBudgetCategoryDto) {
    return this.budgetCategoriesService.create(createBudgetCategoryDto);
  }

  /**
   * Get all budget categories with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of budget categories and total count
   */
  @Get()
  @ApiOperation({ summary: 'Get all budget categories with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of budget categories with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.budgetCategoriesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a budget category by ID
   * @param id The ID of the budget category
   * @returns The budget category if found
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a budget category by ID' })
  @ApiParam({ name: 'id', description: 'Budget category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the budget category with the specified ID' })
  @ApiResponse({ status: 404, description: 'Budget category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.budgetCategoriesService.findOne(id);
  }

  /**
   * Update a budget category by ID (PUT - full update)
   * @param id The ID of the budget category to update
   * @param updateBudgetCategoryDto The data to update
   * @returns The updated budget category
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a budget category (full update)' })
  @ApiParam({ name: 'id', description: 'Budget category ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateBudgetCategoryDto, description: 'Updated budget category data' })
  @ApiResponse({ status: 200, description: 'The budget category has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Budget category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateBudgetCategoryDto: UpdateBudgetCategoryDto,
  ) {
    return this.budgetCategoriesService.update(id, updateBudgetCategoryDto);
  }

  /**
   * Partially update a budget category by ID (PATCH - partial update)
   * @param id The ID of the budget category to update
   * @param updateBudgetCategoryDto The data to update
   * @returns The updated budget category
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Partially update a budget category' })
  @ApiParam({ name: 'id', description: 'Budget category ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateBudgetCategoryDto, description: 'Partial budget category data to update' })
  @ApiResponse({ status: 200, description: 'The budget category has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Budget category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async partialUpdate(
    @Param('id') id: string,
    @Body() updateBudgetCategoryDto: UpdateBudgetCategoryDto,
  ) {
    return this.budgetCategoriesService.update(id, updateBudgetCategoryDto);
  }

  /**
   * Soft delete a budget category by ID
   * @param id The ID of the budget category to delete
   * @returns The deleted budget category
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a budget category (archive)' })
  @ApiParam({ name: 'id', description: 'Budget category ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The budget category has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Budget category not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.budgetCategoriesService.remove(id);
  }
}
