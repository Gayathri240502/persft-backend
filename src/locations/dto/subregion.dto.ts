import { ApiProperty } from '@nestjs/swagger';

export class SubregionDto {
  @ApiProperty({ description: 'Subregion ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439015' })
  _id: string;

  @ApiProperty({ description: 'Subregion name', example: 'Southern Asia' })
  name: string;

  @ApiProperty({ description: 'Region ID', example: '507f1f77bcf86cd799439014' })
  region_id: string;

  @ApiProperty({ description: 'Region name', example: 'Asia' })
  region: string;

  @ApiProperty({ description: 'WikiData ID', example: 'Q771405' })
  wikiDataId: string;
}

export class SubregionResponseDto {
  @ApiProperty({ type: [SubregionDto] })
  data: SubregionDto[];

  @ApiProperty({ example: 23 })
  count: number;
}

export class SubregionsByRegionParamDto {
  @ApiProperty({ description: 'Region ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439014' })
  regionId: string;
}
