import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  HttpStatus,
  Put,
} from '@nestjs/common';
import { MerchantsService } from './merchants.service';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { UpdateMerchantDto } from './dto/update-merchant.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { Public, Roles } from 'nest-keycloak-connect';
import { MerchantDto, MerchantListResponseDto, MerchantResponseDto } from './dto/merchant-response.dto';

@ApiTags('merchants')
@Controller('api/v1/merchants')
@ApiBearerAuth('access-token')
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) { }

  @Post()
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({
    summary: 'Create a new merchant',
    description: 'Creates a new merchant with user account and merchant role',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Merchant successfully created',
    type: MerchantResponseDto,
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
  async create(@Body() createMerchantDto: CreateMerchantDto) {
    const merchant = await this.merchantsService.create(createMerchantDto);
    return { merchant };
  }

  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })

  @ApiOperation({
    summary: 'Get all merchants',
    description: 'Retrieves all merchants with pagination, sorting and search',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (1-based)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiQuery({ name: 'sortField', required: false, type: String, description: 'Field to sort by' })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Sort order',
  })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search term' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Merchants successfully retrieved',
    type: MerchantListResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('search') search?: string,
  ) {
    return this.merchantsService.findAll(
      page ? +page : 1,
      limit ? +limit : 10,
      sortField,
      sortOrder,
      search,
    );
  }

  @Get(':keycloakId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })

  @ApiOperation({
    summary: 'Get a merchant by keycloakId',
    description: 'Retrieves a specific merchant by their Keycloak ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Merchant successfully retrieved',
    type: MerchantResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Merchant not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async findOne(@Param('keycloakId') keycloakId: string) {
    const merchant = await this.merchantsService.findOne(keycloakId);
    return { merchant };
  }

  @Put(':keycloakId')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({
    summary: 'Update a merchant',
    description: 'Updates a merchant by their Keycloak ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Merchant successfully updated',
    type: MerchantResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Merchant not found',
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
  async update(
    @Param('keycloakId') keycloakId: string,
    @Body() updateMerchantDto: UpdateMerchantDto,
  ) {
    const merchant = await this.merchantsService.update(keycloakId, updateMerchantDto);
    return { merchant };
  }

  @Delete(':keycloakId')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({
    summary: 'Delete a merchant',
    description: 'Soft deletes a merchant by their Keycloak ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Merchant successfully deleted',
    type: MerchantResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Merchant not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async remove(@Param('keycloakId') keycloakId: string) {
    const merchant = await this.merchantsService.remove(keycloakId);
    return { merchant };
  }

  // Additional endpoints for dropdown selection data

  @Get('dropdown/categories')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get categories for dropdown selection' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns categories with ID and name',
  })
  async getCategoriesForDropdown() {
    return this.merchantsService.getCategoriesForDropdown();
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
    return this.merchantsService.getSubCategoriesForDropdown(categoryId);
  }
}
