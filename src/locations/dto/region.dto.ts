import { ApiProperty } from '@nestjs/swagger';

export class RegionDto {
  @ApiProperty({ description: 'Region ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439014' })
  _id: string;

  @ApiProperty({ description: 'Region name', example: 'Asia' })
  name: string;

  @ApiProperty({ description: 'WikiData ID', example: 'Q48' })
  wikiDataId: string;
}

export class RegionResponseDto {
  @ApiProperty({ type: [RegionDto] })
  data: RegionDto[];

  @ApiProperty({ example: 7 })
  count: number;
}
