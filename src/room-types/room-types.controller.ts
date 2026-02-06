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
import { RoomTypesService } from './room-types.service';
import { CreateRoomTypeDto } from './dto/create-room-type.dto';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto';
import { Roles } from 'nest-keycloak-connect';
import { ResidenceTypesService } from '../residence-types/residence-types.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@Controller('api/v1/room-types')
@ApiTags('room-types')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:designer'] }) // Only admin and designer users can access these endpoints
export class RoomTypesController {
  constructor(
    private readonly roomTypesService: RoomTypesService,
    private readonly residenceTypesService: ResidenceTypesService,
  ) { }

  /**
   * Create a new room type
   * @param createRoomTypeDto The room type data
   * @returns The created room type
   */
  @Post()
  @ApiOperation({ summary: 'Create a new room type' })
  @ApiBody({ type: CreateRoomTypeDto, description: 'Room type data' })
  @ApiResponse({ status: 201, description: 'The room type has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createRoomTypeDto: CreateRoomTypeDto) {
    return this.roomTypesService.create(createRoomTypeDto);
  }

  /**
   * Get all room types with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of room types and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all room types with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of room types with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.roomTypesService.findAll(
      page,
      limit,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  /**
   * Get a list of all room types (id and name only) for dropdown selection
   * @returns List of room types with id and name only
   */
  @Get('selection')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get room types for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of room types with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAllForSelection() {
    return this.roomTypesService.findAllForSelection();
  }

  /**
   * Get a list of all residence types (id and name only) for dropdown selection
   * @returns List of residence types with id and name only
   */
  @Get('residence-types')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get residence types for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of residence types with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getResidenceTypes() {
    return this.residenceTypesService.findAllForSelection();
  }

  /**
   * Get a room type by ID
   * @param id The ID of the room type
   * @returns The room type if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a room type by ID' })
  @ApiParam({ name: 'id', description: 'Room type ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the room type with the specified ID' })
  @ApiResponse({ status: 404, description: 'Room type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.roomTypesService.findOne(id);
  }

  /**
   * Update a room type by ID
   * @param id The ID of the room type to update
   * @param updateRoomTypeDto The data to update
   * @returns The updated room type
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a room type' })
  @ApiParam({ name: 'id', description: 'Room type ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateRoomTypeDto, description: 'Updated room type data' })
  @ApiResponse({ status: 200, description: 'The room type has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Room type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateRoomTypeDto: UpdateRoomTypeDto,
  ) {
    return this.roomTypesService.update(id, updateRoomTypeDto);
  }

  /**
   * Soft delete a room type by ID
   * @param id The ID of the room type to delete
   * @returns The deleted room type
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a room type (archive)' })
  @ApiParam({ name: 'id', description: 'Room type ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The room type has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Room type not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.roomTypesService.remove(id);
  }
}
