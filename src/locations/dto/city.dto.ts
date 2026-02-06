import { ApiProperty } from '@nestjs/swagger';

export class CityDto {
  @ApiProperty({ description: 'City ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439013' })
  _id: string;

  @ApiProperty({ description: 'City name', example: 'Mumbai' })
  name: string;

  @ApiProperty({ description: 'State ID', example: '507f1f77bcf86cd799439012' })
  state_id: string;

  @ApiProperty({ description: 'State code', example: 'MH' })
  state_code: string;

  @ApiProperty({ description: 'State name', example: 'Maharashtra' })
  state_name: string;

  @ApiProperty({ description: 'Country ID', example: '507f1f77bcf86cd799439011' })
  country_id: string;

  @ApiProperty({ description: 'Country code', example: 'IN' })
  country_code: string;

  @ApiProperty({ description: 'Country name', example: 'India' })
  country_name: string;

  @ApiProperty({ description: 'City latitude', example: 19.076 })
  latitude: number;

  @ApiProperty({ description: 'City longitude', example: 72.8777 })
  longitude: number;

  @ApiProperty({ description: 'WikiData ID', example: 'Q1156' })
  wikiDataId: string;
}

export class CityResponseDto {
  @ApiProperty({ type: [CityDto] })
  data: CityDto[];

  @ApiProperty({ example: 200 })
  count: number;
}

export class CitiesByStateParamDto {
  @ApiProperty({ description: 'State ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439012' })
  stateId: string;
}

export class CitiesByCountryParamDto {
  @ApiProperty({ description: 'Country ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439011' })
  countryId: string;
}
