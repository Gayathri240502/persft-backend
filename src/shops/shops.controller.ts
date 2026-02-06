import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  Patch,
  HttpStatus,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ShopsService } from './shops.service';
import { CreateShopDto } from './dto/create-shop.dto';
import { UpdateShopDto } from './dto/update-shop.dto';
import { Public, Roles } from 'nest-keycloak-connect';
import { ShopDto, ShopListResponseDto, ShopResponseDto } from './dto/shop-response.dto';

@ApiTags('shops')
@Controller('api/v1/shops')
@ApiBearerAuth('access-token')
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) { }

  @Post()
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({
    summary: 'Create a new shop',
    description: 'Creates a new shop with user account and shop role',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Shop successfully created',
    type: ShopResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async create(@Body() createShopDto: CreateShopDto) {
    return this.shopsService.create(createShopDto);
  }

  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get all shops with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (1-based)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiQuery({ name: 'sortField', required: false, type: String, description: 'Field to sort by' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort direction' })
  @ApiQuery({ name: 'searchTerm', required: false, type: String, description: 'Search term for filtering' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns paginated shops',
    type: ShopListResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.shopsService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get a shop by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the shop to find' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the shop',
    type: ShopResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Shop not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async findOne(@Param('id') id: string) {
    return this.shopsService.findOne(id);
  }

  @Put(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Update a shop by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the shop to update' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the updated shop',
    type: ShopResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Shop not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async update(@Param('id') id: string, @Body() updateShopDto: UpdateShopDto) {
    return this.shopsService.update(id, updateShopDto);
  }

  @Delete(':id')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({ summary: 'Soft delete a shop by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the shop to delete' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the deleted shop',
    type: ShopResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Shop not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async remove(@Param('id') id: string) {
    return this.shopsService.remove(id);
  }

  // Additional endpoints for dropdown selection data

  @Get('dropdown/countries')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get countries for dropdown selection' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns countries with ID and name',
  })
  async getCountriesForDropdown() {
    return this.shopsService.getCountriesForDropdown();
  }

  @Get('dropdown/states/:countryId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get states for dropdown selection based on country' })
  @ApiParam({ name: 'countryId', description: 'ID of the country to get states for' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns states with ID and name',
  })
  async getStatesForDropdown(@Param('countryId') countryId: string) {
    return this.shopsService.getStatesForDropdown(countryId);
  }

  @Get('dropdown/cities/:stateId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get cities for dropdown selection based on state' })
  @ApiParam({ name: 'stateId', description: 'ID of the state to get cities for' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns cities with ID and name',
  })
  async getCitiesForDropdown(@Param('stateId') stateId: string) {
    return this.shopsService.getCitiesForDropdown(stateId);
  }

  @Get('dropdown/categories')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get categories for dropdown selection' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns categories with ID and name',
  })
  async getCategoriesForDropdown() {
    return this.shopsService.getCategoriesForDropdown();
  }

  @Get('dropdown/subcategories/:categoryId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get subcategories for dropdown selection based on category' })
  @ApiParam({ name: 'categoryId', description: 'ID of the category to get subcategories for' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns subcategories with ID and name',
  })
  async getSubCategoriesForDropdown(@Param('categoryId') categoryId: string) {
    return this.shopsService.getSubCategoriesForDropdown(categoryId);
  }
}
