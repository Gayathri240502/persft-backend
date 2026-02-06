import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreatePayInfoDto {
  @ApiProperty({
    description: 'The base design amount in currency units',
    example: 1000,
    type: Number,
  })
  @IsNotEmpty({ message: 'Design amount is required' })
  @IsNumber({}, { message: 'Design amount must be a number' })
  @Transform(({ value }) => Number(value))
  designAmount: number;

  @ApiProperty({
    description: 'The partial payment percentage (0-100)',
    example: 50,
    minimum: 0,
    maximum: 100,
    type: Number,
  })
  @IsNotEmpty({ message: 'Partial amount percentage is required' })
  @IsNumber({}, { message: 'Partial amount must be a number' })
  @Min(0, { message: 'Partial amount cannot be less than 0%' })
  @Max(100, { message: 'Partial amount cannot be greater than 100%' })
  @Transform(({ value }) => Number(value))
  partialAmount: number;
}
