import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { LocationsService } from './locations.service';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CountryResponseDto,
  StateResponseDto,
  StatesByCountryParamDto,
  CityResponseDto,
  CitiesByStateParamDto,
  CitiesByCountryParamDto,
  RegionResponseDto,
  SubregionResponseDto,
  SubregionsByRegionParamDto,
} from './dto';
import { Roles } from 'nest-keycloak-connect';

@ApiTags('locations')
@Controller('api/v1/locations')
@ApiBearerAuth('access-token')
@Roles({ roles: ['realm:admin'] })
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) { }

  @Get('countries')
  @ApiOperation({ summary: 'Get all countries' })
  @ApiOkResponse({ type: CountryResponseDto })
  async getAllCountries() {
    return this.locationsService.findAllCountries();
  }

  @Get('states')
  @ApiOperation({ summary: 'Get all states' })
  @ApiOkResponse({ type: StateResponseDto })
  async getAllStates() {
    return this.locationsService.findAllStates();
  }

  @Get('states/country/:countryId')
  @ApiOperation({ summary: 'Get all states by country ID' })
  @ApiParam({ name: 'countryId', type: String, description: 'Country ID' })
  @ApiOkResponse({ type: StateResponseDto })
  async getStatesByCountry(@Param() params: StatesByCountryParamDto) {
    return this.locationsService.findStatesByCountry(params.countryId);
  }

  @Get('cities')
  @ApiOperation({ summary: 'Get all cities (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page (default: 100)' })
  @ApiOkResponse({ type: CityResponseDto })
  async getAllCities(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.locationsService.findAllCities(page || 1, limit || 100);
  }

  @Get('cities/state/:stateId')
  @ApiOperation({ summary: 'Get all cities by state ID' })
  @ApiParam({ name: 'stateId', type: String, description: 'State ID' })
  @ApiOkResponse({ type: CityResponseDto })
  async getCitiesByState(@Param() params: CitiesByStateParamDto) {
    return this.locationsService.findCitiesByState(params.stateId);
  }

  @Get('cities/country/:countryId')
  @ApiOperation({ summary: 'Get all cities by country ID (paginated)' })
  @ApiParam({ name: 'countryId', type: String, description: 'Country ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page (default: 100)' })
  @ApiOkResponse({ type: CityResponseDto })
  async getCitiesByCountry(
    @Param() params: CitiesByCountryParamDto,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.locationsService.findCitiesByCountry(params.countryId, page || 1, limit || 100);
  }

  @Get('regions')
  @ApiOperation({ summary: 'Get all regions' })
  @ApiOkResponse({ type: RegionResponseDto })
  async getAllRegions() {
    return this.locationsService.findAllRegions();
  }

  @Get('subregions')
  @ApiOperation({ summary: 'Get all subregions' })
  @ApiOkResponse({ type: SubregionResponseDto })
  async getAllSubregions() {
    return this.locationsService.findAllSubregions();
  }

  @Get('subregions/region/:regionId')
  @ApiOperation({ summary: 'Get all subregions by region ID' })
  @ApiParam({ name: 'regionId', type: String, description: 'Region ID' })
  @ApiOkResponse({ type: SubregionResponseDto })
  async getSubregionsByRegion(@Param() params: SubregionsByRegionParamDto) {
    return this.locationsService.findSubregionsByRegion(params.regionId);
  }
}
