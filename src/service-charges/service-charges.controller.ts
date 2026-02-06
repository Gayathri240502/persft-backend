import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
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
import { ServiceChargesService } from './service-charges.service';
import {
  CreateServiceChargeDto,
  UpdateServiceChargeDto,
  ServiceChargeQueryDto,
  ReorderServiceChargesDto,
} from './dto';
import { ServiceChargeType, CalculationMethod } from './schemas/service-charge-config.schema';

@Controller('api/v1/service-charges')
@ApiTags('service-charges')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:finance', 'realm:project_manager'] })
export class ServiceChargesController {
  constructor(private readonly serviceChargesService: ServiceChargesService) { }

  /**
   * Create a new service charge configuration
   */
  @Post()
  @ApiOperation({ summary: 'Create a new service charge (mandatory or optional addon)' })
  @ApiBody({ type: CreateServiceChargeDto })
  @ApiResponse({ status: 201, description: 'Service charge created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or validation failed' })
  @ApiResponse({ status: 409, description: 'Service charge with this code already exists' })
  async create(@Body() createDto: CreateServiceChargeDto) {
    return this.serviceChargesService.create(createDto);
  }

  /**
   * Get all service charges with filtering and pagination
   */
  @Get()
  @ApiOperation({ summary: 'Get all service charges with filtering and pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'type', required: false, enum: ServiceChargeType, description: 'Filter by type' })
  @ApiQuery({ name: 'calculationMethod', required: false, enum: CalculationMethod, description: 'Filter by calculation method' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search in name, code, or description' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: displayOrder)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: asc)' })
  @ApiQuery({ name: 'includeArchived', required: false, type: Boolean, description: 'Include archived items' })
  @ApiResponse({ status: 200, description: 'Returns paginated list of service charges' })
  async findAll(@Query() query: ServiceChargeQueryDto) {
    return this.serviceChargesService.findAll(query);
  }

  /**
   * Get service charge statistics
   */
  @Get('stats')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'] })
  @ApiOperation({ summary: 'Get statistics about service charges' })
  @ApiResponse({ status: 200, description: 'Returns service charge statistics' })
  async getStats() {
    return this.serviceChargesService.getStats();
  }

  /**
   * Get available charge types
   */
  @Get('types')
  @ApiOperation({ summary: 'Get available charge types (mandatory/optional)' })
  @ApiResponse({ status: 200, description: 'Returns list of charge types' })
  getChargeTypes() {
    return this.serviceChargesService.getChargeTypes();
  }

  /**
   * Get available calculation methods
   */
  @Get('calculation-methods')
  @ApiOperation({ summary: 'Get available calculation methods' })
  @ApiResponse({ status: 200, description: 'Returns list of calculation methods with descriptions' })
  getCalculationMethods() {
    return this.serviceChargesService.getCalculationMethods();
  }

  /**
   * Get all charge codes
   */
  @Get('codes')
  @ApiOperation({ summary: 'Get all existing charge codes (for validation)' })
  @ApiResponse({ status: 200, description: 'Returns list of all charge codes' })
  async getAllCodes() {
    return this.serviceChargesService.getAllCodes();
  }

  /**
   * Seed initial service charges
   */
  @Post('seed')
  @ApiOperation({ summary: 'Seed initial service charges (development/setup)' })
  @ApiResponse({ status: 201, description: 'Returns count of created and skipped charges' })
  async seedInitialCharges() {
    return this.serviceChargesService.seedInitialCharges();
  }

  /**
   * Reorder service charges
   */
  @Patch('reorder')
  @ApiOperation({ summary: 'Reorder service charges by providing ordered list of IDs' })
  @ApiBody({ type: ReorderServiceChargesDto })
  @ApiResponse({ status: 200, description: 'Service charges reordered successfully' })
  async reorder(@Body() reorderDto: ReorderServiceChargesDto) {
    return this.serviceChargesService.reorder(reorderDto);
  }

  /**
   * Get a service charge by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a service charge by ID' })
  @ApiParam({ name: 'id', description: 'Service charge ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the service charge' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async findOne(@Param('id') id: string) {
    return this.serviceChargesService.findOne(id);
  }

  /**
   * Get a service charge by code
   */
  @Get('code/:code')
  @ApiOperation({ summary: 'Get a service charge by code' })
  @ApiParam({ name: 'code', description: 'Service charge code (e.g., ELECTRICIAN)' })
  @ApiResponse({ status: 200, description: 'Returns the service charge' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async findByCode(@Param('code') code: string) {
    return this.serviceChargesService.findByCode(code);
  }

  /**
   * Update a service charge by ID
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a service charge (full update)' })
  @ApiParam({ name: 'id', description: 'Service charge ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateServiceChargeDto })
  @ApiResponse({ status: 200, description: 'Service charge updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or validation failed' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateServiceChargeDto) {
    return this.serviceChargesService.update(id, updateDto);
  }

  /**
   * Partially update a service charge by ID
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Partially update a service charge' })
  @ApiParam({ name: 'id', description: 'Service charge ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateServiceChargeDto })
  @ApiResponse({ status: 200, description: 'Service charge updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or validation failed' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async partialUpdate(@Param('id') id: string, @Body() updateDto: UpdateServiceChargeDto) {
    return this.serviceChargesService.update(id, updateDto);
  }

  /**
   * Toggle active status of a service charge
   */
  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Toggle active status of a service charge' })
  @ApiParam({ name: 'id', description: 'Service charge ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Active status toggled successfully' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async toggleActive(@Param('id') id: string) {
    return this.serviceChargesService.toggleActive(id);
  }

  /**
   * Soft delete (archive) a service charge
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete (archive) a service charge' })
  @ApiParam({ name: 'id', description: 'Service charge ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Service charge archived successfully' })
  @ApiResponse({ status: 404, description: 'Service charge not found' })
  async remove(@Param('id') id: string) {
    return this.serviceChargesService.remove(id);
  }
}
