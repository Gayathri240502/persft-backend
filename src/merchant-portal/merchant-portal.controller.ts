import { Controller, Get, Query, Param, Res, HttpException, HttpStatus, Logger, UseGuards, StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { MerchantPortalService } from './merchant-portal.service';
import { AuthGuard, Roles, RoleMatchingMode, AuthenticatedUser } from 'nest-keycloak-connect';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { WorkOrderQueryDto } from '../work-orders/dto/work-order-query.dto';
import {
  MerchantWorkOrderResponseDto,
  MerchantWorkOrderListResponseDto,
  MerchantProductListResponseDto
} from '../work-orders/dto/merchant-work-order-response.dto';
import * as PDFDocument from 'pdfkit';

@ApiTags('Merchant Portal')
@ApiBearerAuth()
@Controller('merchant-portal')
@UseGuards(AuthGuard)
@Roles({ roles: ['realm:merchant'], mode: RoleMatchingMode.ANY })
export class MerchantPortalController {
  private readonly logger = new Logger(MerchantPortalController.name);

  constructor(private readonly merchantPortalService: MerchantPortalService) { }

  @Get('work-orders')
  @ApiOperation({
    summary: 'Get merchant work orders',
    description: 'Retrieve work orders with products assigned to the authenticated merchant',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (1-based)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({
    status: 200,
    description: 'Work orders retrieved successfully',
    type: MerchantWorkOrderListResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions (merchant role required)',
  })
  async getMerchantWorkOrders(
    @AuthenticatedUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<MerchantWorkOrderListResponseDto> {
    this.logger.log(`Merchant ${user.email} requesting work orders`);
    return this.merchantPortalService.getMerchantWorkOrders(
      user.sub,
      page ? +page : 1,
      limit ? +limit : 10,
    );
  }

  @Get('work-orders/:workOrderId')
  @ApiOperation({
    summary: 'Get specific merchant work order',
    description: 'Retrieve detailed information about a specific work order (filtered to assigned products only)',
  })
  @ApiParam({
    name: 'workOrderId',
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  @ApiResponse({
    status: 200,
    description: 'Work order retrieved successfully',
    type: MerchantWorkOrderResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Work order not found or no products assigned to merchant',
  })
  async getMerchantWorkOrder(
    @Param('workOrderId') workOrderId: string,
    @AuthenticatedUser() user: any,
  ): Promise<MerchantWorkOrderResponseDto> {
    this.logger.log(`Merchant ${user.email} requesting work order: ${workOrderId}`);
    return this.merchantPortalService.getMerchantWorkOrder(user.sub, workOrderId);
  }

  @Get('products')
  @ApiOperation({
    summary: 'Get all assigned products',
    description: 'Retrieve all products assigned to the authenticated merchant across all work orders',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (1-based)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({
    status: 200,
    description: 'Products retrieved successfully',
    type: MerchantProductListResponseDto,
  })
  async getMerchantProducts(
    @AuthenticatedUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<MerchantProductListResponseDto> {
    this.logger.log(`Merchant ${user.email} requesting assigned products`);
    return this.merchantPortalService.getMerchantProducts(
      user.sub,
      page ? +page : 1,
      limit ? +limit : 10,
    );
  }

  @Get('po/:productId/download')
  @ApiOperation({
    summary: 'Download PO PDF for product',
    description: 'Generate and download PO PDF for a specific product assigned to the merchant',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'PO PDF generated and downloaded successfully',
    headers: {
      'Content-Type': {
        description: 'application/pdf',
      },
      'Content-Disposition': {
        description: 'attachment; filename="PO-{poNumber}.pdf"',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found, not assigned to merchant, or PO not available',
  })
  async downloadProductPO(
    @Param('productId') productId: string,
    @AuthenticatedUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    this.logger.log(`Merchant ${user.email} downloading PO for product: ${productId}`);

    // Get PO data from database with status validation
    const poData = await this.merchantPortalService.getMerchantProductPO(user.sub, productId);

    // Generate PDF from PO data (temporary implementation)
    const pdfBuffer = await this.generatePOPDF(poData);

    // Set response headers
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="PO-${poData.poNumber}.pdf"`,
    });

    return new StreamableFile(pdfBuffer);
  }


  /**
   * Generate PDF from PO data using PDFKit
   */
  private async generatePOPDF(poData: any): Promise<Buffer> {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      try {
        // Header with company branding
        doc.fontSize(24)
          .fillColor('#2c3e50')
          .text('PURCHASE ORDER', 50, 50, { align: 'center' });

        doc.fontSize(14)
          .fillColor('#7f8c8d')
          .text(`PO #: ${poData.poNumber}`, 50, 85, { align: 'center' });

        doc.fontSize(10)
          .text(`Generated: ${new Date(poData.generatedAt).toLocaleDateString()}`, 50, 105, { align: 'center' });

        // Draw separator line
        doc.strokeColor('#bdc3c7')
          .lineWidth(1)
          .moveTo(50, 125)
          .lineTo(550, 125)
          .stroke();

        // Merchant Details Section
        doc.fontSize(14)
          .fillColor('#2c3e50')
          .text('MERCHANT DETAILS', 50, 145);

        doc.fontSize(11)
          .fillColor('#34495e')
          .text(`Business Name: ${poData.merchantDetails.businessName}`, 50, 170)
          .text(`Contact: ${poData.merchantDetails.contactPerson || 'N/A'}`, 50, 185)
          .text(`Email: ${poData.merchantDetails.email || 'N/A'}`, 50, 200)
          .text(`Phone: ${poData.merchantDetails.phone || 'N/A'}`, 50, 215)
          .text(`Address: ${poData.merchantDetails.address}`, 50, 230);

        // Work Order Details Section
        doc.fontSize(14)
          .fillColor('#2c3e50')
          .text('WORK ORDER DETAILS', 300, 145);

        doc.fontSize(11)
          .fillColor('#34495e')
          .text(`Work Order ID: ${poData.workOrderDetails.workOrderId}`, 300, 170)
          .text(`Customer: ${poData.workOrderDetails.customerName}`, 300, 185)
          .text(`Project: ${poData.workOrderDetails.projectName || 'N/A'}`, 300, 200)
          .text(`Expected Start: ${poData.workOrderDetails.expectedStartDate ? new Date(poData.workOrderDetails.expectedStartDate).toLocaleDateString() : 'TBD'}`, 300, 215)
          .text(`Target Days: ${poData.targetDays || 'N/A'}`, 300, 230);

        // Items Section
        let yPos = 280;
        doc.fontSize(14)
          .fillColor('#2c3e50')
          .text('ORDER ITEMS', 50, yPos);

        yPos += 25;

        // Table headers
        doc.fontSize(10)
          .fillColor('#7f8c8d')
          .text('#', 50, yPos)
          .text('Item Description', 80, yPos)
          .text('Quantity', 350, yPos)
          .text('Unit Price', 420, yPos)
          .text('Total', 490, yPos);

        yPos += 15;

        // Draw header line
        doc.strokeColor('#bdc3c7')
          .lineWidth(0.5)
          .moveTo(50, yPos)
          .lineTo(550, yPos)
          .stroke();

        yPos += 10;

        // Items
        doc.fontSize(9).fillColor('#2c3e50');
        let totalAmount = 0;

        poData.items.forEach((item: any, index: number) => {
          const itemTotal = (item.quantity || 1) * (item.unitPrice || 0);
          totalAmount += itemTotal;

          doc.text(`${index + 1}`, 50, yPos)
            .text(item.name || item.description || 'Item', 80, yPos, { width: 260 })
            .text(`${item.quantity || 1}`, 350, yPos)
            .text(`$${(item.unitPrice || 0).toFixed(2)}`, 420, yPos)
            .text(`$${itemTotal.toFixed(2)}`, 490, yPos);

          yPos += 20;

          // Add new page if needed
          if (yPos > 700) {
            doc.addPage();
            yPos = 50;
          }
        });

        // Total section
        yPos += 10;
        doc.strokeColor('#bdc3c7')
          .lineWidth(0.5)
          .moveTo(350, yPos)
          .lineTo(550, yPos)
          .stroke();

        yPos += 15;
        doc.fontSize(12)
          .fillColor('#2c3e50')
          .text('TOTAL AMOUNT:', 350, yPos)
          .fontSize(14)
          .fillColor('#e74c3c')
          .text(`$${totalAmount.toFixed(2)}`, 490, yPos);

        // Footer
        yPos += 50;
        doc.fontSize(8)
          .fillColor('#7f8c8d')
          .text('This is a system-generated purchase order. Please retain for your records.', 50, yPos, { align: 'center' })
          .text(`Generated by: ${poData.generatedBy || 'Persft Admin System'}`, 50, yPos + 15, { align: 'center' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}
