import { Controller, Get, Query, Param, ParseIntPipe, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { DesignPaymentsService } from './design-payments.service';
import { DesignPaymentResponseDto } from './dto/design-payment.dto';
import { DesignPaymentQueryDto } from './dto/design-payment-query.dto';
import { Roles } from 'nest-keycloak-connect';

@Controller('api/v1/design-payments')
@ApiTags('Design Payments')
export class DesignPaymentsController {
  private readonly logger = new Logger(DesignPaymentsController.name);

  constructor(private readonly designPaymentsService: DesignPaymentsService) { }

  @Get()
  @Roles({ roles: ['realm:admin', 'realm:finance'] })
  @ApiOperation({ summary: 'Get all design payments with pagination, filtering, and search' })
  @ApiResponse({
    status: 200,
    description: 'List of design payments retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        payments: {
          type: 'array',
          items: { $ref: '#/components/schemas/DesignPaymentResponseDto' },
        },
        total: { type: 'number', example: 100 },
        page: { type: 'number', example: 1 },
        limit: { type: 'number', example: 10 },
        totalPages: { type: 'number', example: 10 },
      },
    },
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiQuery({ name: 'sortField', required: false, type: String, description: 'Field to sort by' })
  @ApiQuery({ name: 'sortOrder', required: false, type: String, description: 'Sort order (asc/desc)' })
  @ApiQuery({ name: 'customerId', required: false, type: String, description: 'Filter by customer ID' })
  @ApiQuery({ name: 'projectId', required: false, type: String, description: 'Filter by project ID' })
  @ApiQuery({ name: 'isValid', required: false, type: Boolean, description: 'Filter by validity' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search across customer username, name, email, project name, order ID, and payment ID' })
  async findAll(@Query() queryDto: DesignPaymentQueryDto) {
    try {
      const result = await this.designPaymentsService.findAll(queryDto);

      this.logger.log(`Retrieved ${result.payments.length} design payments (search: "${queryDto.search || 'none'}")`);
      return result;
    } catch (error) {
      this.logger.error(`Error retrieving design payments: ${error.message}`);
      throw error;
    }
  }

  @Get(':id')
  @Roles({ roles: ['realm:admin', 'realm:finance'] })
  @ApiOperation({
    summary: 'Get a single design payment',
    description: 'Returns a design payment by ID with customer and project details',
  })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Returns a single design payment with details' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @ApiResponse({ status: 404, description: 'Not Found - Design payment with the given ID was not found' })
  @ApiParam({ name: 'id', description: 'Design payment ID', type: String })
  async findOne(@Param('id') id: string) {
    return this.designPaymentsService.findOne(id);
  }
}
