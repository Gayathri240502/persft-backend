import { ApiProperty } from '@nestjs/swagger';

export class CountryDto {
  @ApiProperty({ description: 'Country ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ description: 'Country name', example: 'India' })
  name: string;

  @ApiProperty({ description: 'Country ISO2 code', example: 'IN' })
  iso2: string;

  @ApiProperty({ description: 'Country ISO3 code', example: 'IND' })
  iso3: string;

  @ApiProperty({ description: 'Country numeric code', example: '356' })
  numeric_code: string;

  @ApiProperty({ description: 'Country phone code', example: '+91' })
  phone_code: string;

  @ApiProperty({ description: 'Country capital city', example: 'New Delhi' })
  capital: string;

  @ApiProperty({ description: 'Country currency code', example: 'INR' })
  currency: string;

  @ApiProperty({ description: 'Country currency name', example: 'Indian Rupee' })
  currency_name: string;

  @ApiProperty({ description: 'Country currency symbol', example: '₹' })
  currency_symbol: string;

  @ApiProperty({ description: 'Country top-level domain', example: '.in' })
  tld: string;

  @ApiProperty({ description: 'Country native name', example: 'भारत' })
  native: string;

  @ApiProperty({ description: 'Country region', example: 'Asia' })
  region: string;

  @ApiProperty({ description: 'Country subregion', example: 'Southern Asia' })
  subregion: string;

  @ApiProperty({ description: 'Country latitude', example: 20 })
  latitude: number;

  @ApiProperty({ description: 'Country longitude', example: 77 })
  longitude: number;

  @ApiProperty({ description: 'Country emoji', example: '🇮🇳' })
  emoji: string;

  @ApiProperty({ description: 'Country emoji unicode', example: 'U+1F1EE U+1F1F3' })
  emojiU: string;
}

export class CountryResponseDto {
  @ApiProperty({ type: [CountryDto] })
  data: CountryDto[];

  @ApiProperty({ example: 250 })
  count: number;
}
