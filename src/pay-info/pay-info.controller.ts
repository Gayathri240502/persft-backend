import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PayInfoService } from './pay-info.service';
import { CreatePayInfoDto } from './dto/create-pay-info.dto';
import { UpdatePayInfoDto } from './dto/update-pay-info.dto';
import { Roles } from 'nest-keycloak-connect';

@ApiTags('pay-info')
@ApiBearerAuth('access-token')
@Roles({ roles: ["realm:admin", "realm:finance", "realm:support", "realm:vendor"] }) // Restrict all endpoints to admin, finance, support and vendor users only
@Controller('api/v1/pay-info')
export class PayInfoController {
  constructor(private readonly payInfoService: PayInfoService) { }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Update the pay info configuration' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'The pay info has been successfully updated',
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
    description: 'Forbidden - requires admin role',
  })
  create(@Body() createPayInfoDto: CreatePayInfoDto) {
    return this.payInfoService.create(createPayInfoDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get the pay info configuration' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully retrieved pay info',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden - requires admin role',
  })
  findAll() {
    return this.payInfoService.findAll();
  }

  @Patch()
  @ApiOperation({ summary: 'Update the pay info configuration' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully updated pay info',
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
    description: 'Forbidden - requires admin role',
  })
  update(@Body() updatePayInfoDto: UpdatePayInfoDto) {
    return this.payInfoService.update(updatePayInfoDto);
  }
}
