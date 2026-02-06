import { ApiProperty } from '@nestjs/swagger';

export class StateDto {
  @ApiProperty({ description: 'State ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439012' })
  _id: string;

  @ApiProperty({ description: 'State name', example: 'Maharashtra' })
  name: string;

  @ApiProperty({ description: 'Country ID', example: '507f1f77bcf86cd799439011' })
  country_id: string;

  @ApiProperty({ description: 'Country code', example: 'IN' })
  country_code: string;

  @ApiProperty({ description: 'Country name', example: 'India' })
  country_name: string;

  @ApiProperty({ description: 'State code', example: 'MH' })
  state_code: string;

  @ApiProperty({ description: 'State type', example: 'state' })
  type: string;

  @ApiProperty({ description: 'State latitude', example: 19.75 })
  latitude: number;

  @ApiProperty({ description: 'State longitude', example: 75.7139 })
  longitude: number;
}

export class StateResponseDto {
  @ApiProperty({ type: [StateDto] })
  data: StateDto[];

  @ApiProperty({ example: 36 })
  count: number;
}

export class StatesByCountryParamDto {
  @ApiProperty({ description: 'Country ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439011' })
  countryId: string;
}
