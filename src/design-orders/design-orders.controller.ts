import {
  Controller,
  Get,
  Param,
  Query,
  Patch,
  Body,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard, RoleGuard, Roles } from 'nest-keycloak-connect';
import { DesignOrdersService } from './design-orders.service';
import { DesignOrderQueryDto } from './dto/design-order-query.dto';
import {
  DesignOrderResponseDto,
  DesignOrderListResponseDto,
  DesignOrderPaymentsResponseDto,
} from './dto/design-order-response.dto';

@ApiTags('Admin - Design Orders')
@ApiBearerAuth()
@Controller('api/v1/admin/design-orders')
@UseGuards(AuthGuard, RoleGuard)
export class DesignOrdersController {
  constructor(private readonly designOrdersService: DesignOrdersService) { }

  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:designer', 'realm:support', 'realm:vendor'] })
  @ApiOperation({
    summary: 'Get all design orders',
    description: 'Retrieve a paginated list of all design orders with optional filtering'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Design orders retrieved successfully',
    type: DesignOrderListResponseDto,
  })
  @ApiQuery({ type: DesignOrderQueryDto })
  async findAll(@Query() query: DesignOrderQueryDto): Promise<DesignOrderListResponseDto> {
    return this.designOrdersService.findAll(query);
  }

  @Get('statistics')
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:designer', 'realm:support', 'realm:vendor'] })
  @ApiOperation({
    summary: 'Get design orders statistics',
    description: 'Get statistical overview of design orders for admin dashboard'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalOrders: { type: 'number' },
        completedOrders: { type: 'number' },
        pendingOrders: { type: 'number' },
        cancelledOrders: { type: 'number' },
        totalRevenue: { type: 'number' },
        recentOrders: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              orderId: { type: 'string' },
              customerEmail: { type: 'string' },
              status: { type: 'string' },
              totalAmount: { type: 'number' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  async getStatistics() {
    return this.designOrdersService.getStatistics();
  }

  @Get(':orderId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:designer', 'realm:support', 'realm:vendor'] })
  @ApiOperation({
    summary: 'Get design order by ID',
    description: 'Retrieve detailed information about a specific design order'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Design order ID',
    example: 'DO-abc123-1642598400000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Design order retrieved successfully',
    type: DesignOrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Design order not found',
  })
  async findOne(@Param('orderId') orderId: string): Promise<DesignOrderResponseDto> {
    return this.designOrdersService.findOne(orderId);
  }

  @Get(':orderId/payments')
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:designer', 'realm:support', 'realm:vendor'] })
  @ApiOperation({
    summary: 'Get design order payments',
    description: 'Retrieve payment information and stages for a specific design order'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Design order ID',
    example: 'DO-abc123-1642598400000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Design order payments retrieved successfully',
    type: DesignOrderPaymentsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Design order not found',
  })
  async getPayments(@Param('orderId') orderId: string): Promise<DesignOrderPaymentsResponseDto> {
    return this.designOrdersService.getPayments(orderId);
  }

  @Patch(':orderId/archive')
  @Roles({ roles: ['realm:admin'] })
  @ApiOperation({
    summary: 'Archive/unarchive design order',
    description: 'Update the archive status of a design order'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Design order ID',
    example: 'DO-abc123-1642598400000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Design order archive status updated successfully',
    type: DesignOrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Design order not found',
  })
  async updateArchiveStatus(
    @Param('orderId') orderId: string,
    @Body() body: { isArchived: boolean },
  ): Promise<DesignOrderResponseDto> {
    return this.designOrdersService.updateArchiveStatus(orderId, body.isArchived);
  }
}
