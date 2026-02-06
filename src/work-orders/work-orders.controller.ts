import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Logger,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard, Roles, RoleMatchingMode, AuthenticatedUser } from 'nest-keycloak-connect';
import { WorkOrdersService } from './work-orders.service';
import { WorkOrderQueryDto } from './dto/work-order-query.dto';
import { UpdateWorkTaskStatusDto, UpdateWorkGroupStatusDto, StatusUpdateResponseDto } from './dto/update-status.dto';
import { WorkOrderResponseDto, WorkOrderListResponseDto } from './dto/work-order-response.dto';
import { AssignMerchantDto, UnassignMerchantDto, MerchantAssignmentResponseDto } from './dto/assign-merchant.dto';

@ApiTags('Work Orders')
@ApiBearerAuth()
@Controller('api/v1/work-orders')
@UseGuards(AuthGuard)
@Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:finance', 'realm:support', 'realm:vendor'], mode: RoleMatchingMode.ANY })
export class WorkOrdersController {
  private readonly logger = new Logger(WorkOrdersController.name);

  constructor(private readonly workOrdersService: WorkOrdersService) { }

  @Get()
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })
  @ApiOperation({
    summary: 'Get all work orders',
    description: 'Retrieve all work orders with filtering and pagination options',
  })
  @ApiResponse({
    status: 200,
    description: 'Work orders retrieved successfully',
    type: WorkOrderListResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (admin role required)',
  })
  async getAllWorkOrders(
    @Query() query: WorkOrderQueryDto,
    @AuthenticatedUser() user: any,
  ): Promise<WorkOrderListResponseDto> {
    this.logger.log(`Admin ${user.email} requesting work orders with filters: ${JSON.stringify(query)}`);
    return this.workOrdersService.getAllWorkOrders(query);
  }

  @Get(':workOrderId')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })
  @ApiOperation({
    summary: 'Get work order by ID',
    description: 'Retrieve detailed information about a specific work order',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiResponse({
    status: 200,
    description: 'Work order retrieved successfully',
    type: WorkOrderResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (admin role required)',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order not found',
  })
  async getWorkOrderById(
    @Param('workOrderId') workOrderId: string,
    @AuthenticatedUser() user: any,
  ): Promise<WorkOrderResponseDto> {
    this.logger.log(`Admin ${user.email} requesting work order: ${workOrderId}`);
    return this.workOrdersService.getWorkOrderById(workOrderId);
  }

  @Patch(':workOrderId/groups/:workGroupId/tasks/:workTaskId/status')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })
  @ApiOperation({
    summary: 'Update work task status',
    description: 'Update the status, dates, and notes of a specific work task',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'workGroupId',
    description: 'Work group ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiParam({
    name: 'workTaskId',
    description: 'Work task ID',
    example: '507f1f77bcf86cd799439012',
  })
  @ApiResponse({
    status: 200,
    description: 'Work task status updated successfully',
    type: StatusUpdateResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid input data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (admin role required)',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order, work group, or work task not found',
  })
  async updateWorkTaskStatus(
    @Param('workOrderId') workOrderId: string,
    @Param('workGroupId') workGroupId: string,
    @Param('workTaskId') workTaskId: string,
    @Body() updateDto: UpdateWorkTaskStatusDto,
    @AuthenticatedUser() user: any,
  ): Promise<StatusUpdateResponseDto> {
    this.logger.log(
      `Admin ${user.email} updating work task ${workTaskId} status to ${updateDto.status} in work order ${workOrderId}`,
    );

    const updatedWorkOrder = await this.workOrdersService.updateWorkTaskStatus(
      workOrderId,
      workGroupId,
      workTaskId,
      updateDto,
      user.email,
    );

    return {
      success: true,
      message: 'Work task status updated successfully',
      workOrder: updatedWorkOrder,
    };
  }

  @Patch(':workOrderId/groups/:workGroupId/status')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })
  @ApiOperation({
    summary: 'Update work group status',
    description: 'Update the status, dates, and notes of a specific work group',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'workGroupId',
    description: 'Work group ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Work group status updated successfully',
    type: StatusUpdateResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid input data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (admin role required)',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order or work group not found',
  })
  async updateWorkGroupStatus(
    @Param('workOrderId') workOrderId: string,
    @Param('workGroupId') workGroupId: string,
    @Body() updateDto: UpdateWorkGroupStatusDto,
    @AuthenticatedUser() user: any,
  ): Promise<StatusUpdateResponseDto> {
    this.logger.log(
      `Admin ${user.email} updating work group ${workGroupId} status to ${updateDto.status} in work order ${workOrderId}`,
    );

    const updatedWorkOrder = await this.workOrdersService.updateWorkGroupStatus(
      workOrderId,
      workGroupId,
      updateDto,
      user.email,
    );

    return {
      success: true,
      message: 'Work group status updated successfully',
      workOrder: updatedWorkOrder,
    };
  }

  @Delete(':workOrderId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Archive work order',
    description: 'Archive a work order (soft delete)',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiResponse({
    status: 204,
    description: 'Work order archived successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (admin role required)',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order not found',
  })
  async archiveWorkOrder(
    @Param('workOrderId') workOrderId: string,
    @AuthenticatedUser() user: any,
  ): Promise<void> {
    this.logger.log(`Admin ${user.email} archiving work order: ${workOrderId}`);
    await this.workOrdersService.archiveWorkOrder(workOrderId, user.email);
  }

  @Post(':workOrderId/products/:productId/assign-merchant')
  @ApiOperation({
    summary: 'Assign merchant to product',
    description: 'Assign a merchant to a specific product in a work order',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Merchant successfully assigned to product',
    type: MerchantAssignmentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Product already assigned or invalid data',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order, product, or merchant not found',
  })
  async assignMerchantToProduct(
    @Param('workOrderId') workOrderId: string,
    @Param('productId') productId: string,
    @Body() assignDto: AssignMerchantDto,
    @AuthenticatedUser() user: any,
  ): Promise<MerchantAssignmentResponseDto> {
    this.logger.log(
      `Admin ${user.email} assigning merchant ${assignDto.merchantId} to product ${productId} in work order ${workOrderId}`,
    );
    return this.workOrdersService.assignMerchantToProduct(
      workOrderId,
      productId,
      assignDto,
      user.sub,
    );
  }

  @Delete(':workOrderId/products/:productId/unassign-merchant')
  @ApiOperation({
    summary: 'Unassign merchant from product',
    description: 'Remove merchant assignment from a specific product in a work order',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Merchant successfully unassigned from product',
    type: MerchantAssignmentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Product not assigned to any merchant',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order or product not found',
  })
  async unassignMerchantFromProduct(
    @Param('workOrderId') workOrderId: string,
    @Param('productId') productId: string,
    @Body() unassignDto: UnassignMerchantDto,
    @AuthenticatedUser() user: any,
  ): Promise<MerchantAssignmentResponseDto> {
    this.logger.log(
      `Admin ${user.email} unassigning merchant from product ${productId} in work order ${workOrderId}`,
    );
    return this.workOrdersService.unassignMerchantFromProduct(
      workOrderId,
      productId,
      unassignDto,
      user.sub,
    );
  }

  @Get(':workOrderId/merchant-assignments')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })

  @ApiOperation({
    summary: 'Get merchant assignments for work order',
    description: 'Retrieve all merchant assignments for a specific work order',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiResponse({
    status: 200,
    description: 'Merchant assignments retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order not found',
  })
  async getMerchantAssignments(
    @Param('workOrderId') workOrderId: string,
    @AuthenticatedUser() user: any,
  ): Promise<any> {
    this.logger.log(`Admin ${user.email} requesting merchant assignments for work order: ${workOrderId}`);
    return this.workOrdersService.getMerchantAssignments(workOrderId);
  }

  @Post(':workOrderId/products/:productId/generate-po')
  @ApiOperation({
    summary: 'Generate PO data for product',
    description: 'Generate and store PO data for a specific product assigned to a merchant',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'PO data generated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Product not assigned to merchant',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order or product not found',
  })
  async generatePOData(
    @Param('workOrderId') workOrderId: string,
    @Param('productId') productId: string,
    @AuthenticatedUser() user: any,
  ): Promise<any> {
    this.logger.log(
      `Admin ${user.email} generating PO data for product ${productId} in work order ${workOrderId}`,
    );
    return this.workOrdersService.generatePOData(workOrderId, productId, user.sub);
  }

  @Get(':workOrderId/products/:productId/po-data')
  @Roles({ roles: ['realm:admin', 'realm:project_manager'], mode: RoleMatchingMode.ANY })

  @ApiOperation({
    summary: 'Get PO data for product',
    description: 'Retrieve stored PO data for a specific product',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'PO data retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Work order, product, or PO data not found',
  })
  async getPOData(
    @Param('workOrderId') workOrderId: string,
    @Param('productId') productId: string,
    @AuthenticatedUser() user: any,
  ): Promise<any> {
    this.logger.log(
      `Admin ${user.email} requesting PO data for product ${productId} in work order ${workOrderId}`,
    );
    return this.workOrdersService.getPOData(workOrderId, productId);
  }
}
