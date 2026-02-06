import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  Put,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { KiosksService } from './kiosks.service';
import { CreateKioskDto } from './dto/create-kiosk.dto';
import { UpdateKioskDto } from './dto/update-kiosk.dto';
import { Public, Roles } from 'nest-keycloak-connect';
import { KioskDto, KioskListResponseDto, KioskResponseDto } from './dto/kiosk-response.dto';

@ApiTags('kiosks')
@Controller('api/v1/kiosks')
@ApiBearerAuth('access-token')
@Roles({roles:["realm:admin"]})
export class KiosksController {
  constructor(private readonly kiosksService: KiosksService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new kiosk',
    description: 'Creates a new kiosk with user account and kiosk role',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Kiosk successfully created',
    type: KioskResponseDto,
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
  async create(@Body() createKioskDto: CreateKioskDto) {
    return this.kiosksService.create(createKioskDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all kiosks with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (1-based)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiQuery({ name: 'sortField', required: false, type: String, description: 'Field to sort by' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort direction' })
  @ApiQuery({ name: 'searchTerm', required: false, type: String, description: 'Search term for filtering' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns paginated kiosks',
    type: KioskListResponseDto,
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
    return this.kiosksService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      sortField,
      sortOrder,
      searchTerm,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a kiosk by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the kiosk to find' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the kiosk',
    type: KioskResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Kiosk not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async findOne(@Param('id') id: string) {
    return this.kiosksService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a kiosk by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the kiosk to update' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the updated kiosk',
    type: KioskResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Kiosk not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async update(@Param('id') id: string, @Body() updateKioskDto: UpdateKioskDto) {
    return this.kiosksService.update(id, updateKioskDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a kiosk by Keycloak ID' })
  @ApiParam({ name: 'id', description: 'Keycloak ID of the kiosk to delete' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the deleted kiosk',
    type: KioskResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Kiosk not found',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async remove(@Param('id') id: string) {
    return this.kiosksService.remove(id);
  }

  // Additional endpoints for dropdown selection data
  
  @Get('dropdown/projects')
  @ApiOperation({ summary: 'Get projects for dropdown selection' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns projects with ID and name',
  })
  async getProjectsForDropdown() {
    // This endpoint will be implemented in the next step
    return this.kiosksService.getProjectsForDropdown();
  }

  @Get('dropdown/countries')
  @ApiOperation({ summary: 'Get countries for dropdown selection' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns countries with ID and name',
  })
  async getCountriesForDropdown() {
    // This endpoint will be implemented in the next step
    return this.kiosksService.getCountriesForDropdown();
  }

  @Get('dropdown/states/:countryId')
  @ApiOperation({ summary: 'Get states for dropdown selection based on country' })
  @ApiParam({ name: 'countryId', description: 'ID of the country to get states for' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns states with ID and name',
  })
  async getStatesForDropdown(@Param('countryId') countryId: string) {
    // This endpoint will be implemented in the next step
    return this.kiosksService.getStatesForDropdown(countryId);
  }

  @Get('dropdown/cities/:stateId')
  @ApiOperation({ summary: 'Get cities for dropdown selection based on state' })
  @ApiParam({ name: 'stateId', description: 'ID of the state to get cities for' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns cities with ID and name',
  })
  async getCitiesForDropdown(@Param('stateId') stateId: string) {
    // This endpoint will be implemented in the next step
    return this.kiosksService.getCitiesForDropdown(stateId);
  }
}
