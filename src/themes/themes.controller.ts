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
import { ThemesService } from './themes.service';
import { CreateThemeDto } from './dto/create-theme.dto';
import { UpdateThemeDto } from './dto/update-theme.dto';
import { Roles } from 'nest-keycloak-connect';
import { RoomTypesService } from '../room-types/room-types.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@Controller('api/v1/themes')
@ApiTags('themes')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin', 'realm:designer'] }) // Only admin and designer users can access these endpoints
export class ThemesController {
  constructor(
    private readonly themesService: ThemesService,
    private readonly roomTypesService: RoomTypesService,
  ) { }

  /**
   * Create a new theme
   * @param createThemeDto The theme data
   * @returns The created theme
   */
  @Post()
  @ApiOperation({ summary: 'Create a new theme' })
  @ApiBody({ type: CreateThemeDto, description: 'Theme data' })
  @ApiResponse({ status: 201, description: 'The theme has been successfully created' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createThemeDto: CreateThemeDto) {
    return this.themesService.create(createThemeDto);
  }

  /**
   * Get all themes with pagination and search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of themes and total count
   */
  @Get()
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get all themes with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
  @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name or description' })
  @ApiResponse({ status: 200, description: 'Returns a list of themes with pagination metadata' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortField') sortField: string = 'createdAt',
    @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
    @Query('searchTerm') searchTerm?: string,
  ) {
    return this.themesService.findAll(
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
  @Get('room-types')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get room types for dropdown selection' })
  @ApiResponse({ status: 200, description: 'Returns a list of room types with id and name for dropdowns' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getRoomTypes() {
    return this.roomTypesService.findAllForSelection();
  }

  /**
   * Get a theme by ID
   * @param id The ID of the theme
   * @returns The theme if found
   */
  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:designer', 'realm:vendor'] })
  @ApiOperation({ summary: 'Get a theme by ID' })
  @ApiParam({ name: 'id', description: 'Theme ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'Returns the theme with the specified ID' })
  @ApiResponse({ status: 404, description: 'Theme not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id') id: string) {
    return this.themesService.findOne(id);
  }

  /**
   * Update a theme by ID
   * @param id The ID of the theme to update
   * @param updateThemeDto The data to update
   * @returns The updated theme
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a theme' })
  @ApiParam({ name: 'id', description: 'Theme ID (MongoDB ObjectId)' })
  @ApiBody({ type: UpdateThemeDto, description: 'Updated theme data' })
  @ApiResponse({ status: 200, description: 'The theme has been successfully updated' })
  @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
  @ApiResponse({ status: 404, description: 'Theme not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async update(
    @Param('id') id: string,
    @Body() updateThemeDto: UpdateThemeDto,
  ) {
    return this.themesService.update(id, updateThemeDto);
  }

  /**
   * Soft delete a theme by ID
   * @param id The ID of the theme to delete
   * @returns The deleted theme
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a theme (archive)' })
  @ApiParam({ name: 'id', description: 'Theme ID (MongoDB ObjectId)' })
  @ApiResponse({ status: 200, description: 'The theme has been successfully archived' })
  @ApiResponse({ status: 404, description: 'Theme not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id') id: string) {
    return this.themesService.remove(id);
  }
}
