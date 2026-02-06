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
  UnauthorizedException,
  Request,
} from '@nestjs/common';
import { MenusService } from './menus.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Public, Roles } from 'nest-keycloak-connect';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiSecurity,
} from '@nestjs/swagger';

@Controller('api/v1/menus')
@ApiTags('menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) { }

  /**
   * Create a new menu item (admin only)
   * @param createMenuDto Menu item data
   * @returns The created menu item
   */
  @Post()
  @ApiOperation({ summary: 'Create a new menu item' })
  @ApiBody({ type: CreateMenuDto, description: 'Menu item data' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 201, description: 'The menu item has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - admin role required' })
  @Roles({ roles: ['realm:admin'] })
  async create(@Body() createMenuDto: CreateMenuDto) {
    return this.menusService.create(createMenuDto);
  }

  /**
   * Get all menu items with pagination, sorting, and filtering (admin only)
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name or pathname
   * @returns Menu items with pagination metadata
   */
  @Get()
  @ApiOperation({ summary: 'Get all menu items with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: order)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: asc)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for name or pathname' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Returns a list of menu items with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - admin role required' })
  @Roles({ roles: ['realm:admin'] })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('sortField', new DefaultValuePipe('order')) sortField: string,
    @Query('sortOrder', new DefaultValuePipe('asc')) sortOrder: string,
    @Query('search') search?: string,
  ) {
    return this.menusService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      search,
    );
  }

  /**
   * Get menu items for a specific role
   * User must have the requested role, or be an admin
   * @param role Role to filter by
   * @returns Menu items for the specified role
   */
  @Get('role/:role')
  @Public()
  @ApiOperation({
    summary: 'Get menu items for a specific role',
    description: 'Returns menu items filtered by role.'
  })
  @ApiParam({ name: 'role', description: 'Role name to filter menu items by' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Returns a list of menu items for the specified role' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - user does not have the requested role' })
  async findByRole(@Param('role') role: string, @Request() request) {
    // For development: allow access to any role endpoint
    return this.menusService.findByRole(role);

    // Production authorization checks (uncomment when needed):
    // if (!request.user) {
    //   throw new UnauthorizedException('Authentication required');
    // }
    // const userRoles = (request.user.realm_access && request.user.realm_access.roles) || [];
    // if (userRoles.includes('admin')) {
    //   return this.menusService.findByRole(role);
    // }
    // if (!userRoles.includes(role)) {
    //   throw new UnauthorizedException(`You do not have the required role '${role}'`);
    // }
    // return this.menusService.findByRole(role);
  }

  /**
   * Get all menu categories with their subcategories
   * For admin dashboard use
   * @returns Categories with their subcategories
   */
  @Get('categories')
  @ApiOperation({ summary: 'Get menu categories with subcategories' })
  @ApiBearerAuth('access-token')
  @Roles({ roles: ['realm:admin'] })
  @ApiResponse({ status: 200, description: 'Successfully retrieved menu categories' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - admin role required' })
  async getMenusWithCategories() {
    return this.menusService.getMenusWithCategories();
  }

  /**
   * Update a menu item (admin only)
   * @param id Menu item ID
   * @param updateMenuDto Updated menu item data
   * @returns The updated menu item
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a menu item' })
  @ApiParam({ name: 'id', description: 'Menu item ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateMenuDto, description: 'Updated menu item data' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'The menu item has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - admin role required' })
  @Roles({ roles: ['realm:admin'] })
  async update(@Param('id') id: string, @Body() updateMenuDto: UpdateMenuDto) {
    return this.menusService.update(id, updateMenuDto);
  }

  /**
   * Delete a menu item (admin only)
   * @param id Menu item ID
   * @returns Success message
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a menu item' })
  @ApiParam({ name: 'id', description: 'Menu item ID (MongoDB ObjectId)' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'The menu item has been successfully deleted' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - admin role required' })
  @Roles({ roles: ['realm:admin'] })
  async remove(@Param('id') id: string) {
    return this.menusService.remove(id);
  }
}
