import { IsBoolean, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';

export class CreateMenuDto {
  @ApiProperty({ description: 'Menu item name (displayed in UI)', example: 'Dashboard' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'URL pathname for menu item', example: '/dashboard', required: false })
  @IsOptional()
  @IsString()
  pathname?: string;

  @ApiProperty({ 
    description: 'Display order for menu item (0-based)',
    example: 0,
    minimum: 0
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Order must be a number' })
  @Min(0, { message: 'Order must be at least 0' })
  @Type(() => Number)
  order: number;

  @ApiPropertyOptional({ 
    description: 'SVG icon for menu item as a string',
    example: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>'
  })
  @IsOptional()
  @IsString()
  image?: string; // SVG tag as string

  @ApiProperty({ 
    description: 'Array of roles that can see this menu item',
    type: [String],
    example: ['admin', 'manager'],
    isArray: true
  })
  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  roles: string[];

  @ApiPropertyOptional({
    description: 'Parent menu ID (for subcategories)',
    example: '507f1f77bcf86cd799439011',
    required: false
  })
  @IsOptional()
  @IsMongoId({ message: 'Parent ID must be a valid MongoDB ID' })
  parentId?: string;

  @ApiPropertyOptional({
    description: 'Whether this item is a category',
    example: true,
    default: false
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => Boolean(value))
  isCategory?: boolean;
}
