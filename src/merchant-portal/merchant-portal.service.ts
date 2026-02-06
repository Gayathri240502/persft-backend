import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkOrder, WorkOrderDocument, MatchedProduct, PoStatus } from '../work-orders/schemas/work-order.schema';
import { Users, UserDocument } from '../users/users.schema';
import { Merchant, MerchantDocument } from '../merchants/schemas/merchant.schema';
import { 
  MerchantWorkOrderResponseDto, 
  MerchantWorkOrderListResponseDto,
  MerchantProductResponseDto,
  MerchantProductListResponseDto 
} from '../work-orders/dto/merchant-work-order-response.dto';

@Injectable()
export class MerchantPortalService {
  private mapPoStatus(status: any): PoStatus {
    if (!status) return PoStatus.NOT_GENERATED;
    if (typeof status === 'string') {
      switch (status) {
        case 'not_generated': return PoStatus.NOT_GENERATED;
        case 'pending': return PoStatus.PENDING;
        case 'issued': return PoStatus.ISSUED;
        default: return PoStatus.NOT_GENERATED;
      }
    }
    return status as PoStatus;
  }
  private readonly logger = new Logger(MerchantPortalService.name);

  constructor(
    @InjectModel(WorkOrder.name) private workOrderModel: Model<WorkOrderDocument>,
    @InjectModel(Users.name) private usersModel: Model<UserDocument>,
    @InjectModel(Merchant.name) private merchantModel: Model<MerchantDocument>,
  ) {}

  /**
   * Get work orders assigned to a specific merchant
   */
  async getMerchantWorkOrders(
    merchantId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<MerchantWorkOrderListResponseDto> {
    try {
      // Verify merchant exists
      const merchant = await this.merchantModel.findOne({ keycloakId: merchantId }).exec();
      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${merchantId} not found`);
      }

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Find work orders that have products assigned to this merchant
      const workOrders = await this.workOrderModel
        .find({
          isArchived: { $ne: true },
          'matchedProducts.assignedMerchantId': merchantId,
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Count total work orders with assigned products
      const total = await this.workOrderModel
        .countDocuments({
          isArchived: { $ne: true },
          'matchedProducts.assignedMerchantId': merchantId,
        })
        .exec();

      const totalPages = Math.ceil(total / limit);

      // Transform work orders to merchant view (filtered)
      const merchantWorkOrders = workOrders.map(workOrder => {
        // Filter only products assigned to this merchant
        const assignedProducts = workOrder.matchedProducts.filter(
          (product: MatchedProduct) => product.assignedMerchantId === merchantId
        );

        return {
          workOrderId: workOrder.workOrderId,
          status: workOrder.status,
          expectedStartDate: workOrder.startDate,
          expectedCompletionDate: workOrder.estimatedCompletionDate,
          assignedProducts: assignedProducts.map(product => ({
            productId: product.productId,
            productName: product.productName,
            obsBrandGoodId: product.obsBrandGoodId,
            coohomId: product.coohomId,
            workGroupName: product.workGroupName,
            workTaskName: product.workTaskName,
            targetDays: product.targetDays,
            bufferDays: product.bufferDays,
            poDays: product.poDays,
            assignedAt: product.assignedAt!,
            assignedByName: product.assignedByName!,
            poStatus: this.mapPoStatus(product.poStatus),
            poAvailable: !!(product.poData),
          })),
          totalAssignedProducts: assignedProducts.length,
          createdAt: new Date(workOrder.startDate),
        } as MerchantWorkOrderResponseDto;
      });

      this.logger.log(`Retrieved ${merchantWorkOrders.length} work orders for merchant ${merchantId}`);

      return {
        workOrders: merchantWorkOrders,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error(`Failed to get merchant work orders: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get a specific work order for a merchant (filtered view)
   */
  async getMerchantWorkOrder(
    merchantId: string,
    workOrderId: string,
  ): Promise<MerchantWorkOrderResponseDto> {
    try {
      // Verify merchant exists
      const merchant = await this.merchantModel.findOne({ keycloakId: merchantId }).exec();
      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${merchantId} not found`);
      }

      // Find work order with products assigned to this merchant
      const workOrder = await this.workOrderModel
        .findOne({
          workOrderId,
          isArchived: { $ne: true },
          'matchedProducts.assignedMerchantId': merchantId,
        })
        .lean()
        .exec();

      if (!workOrder) {
        throw new NotFoundException(
          `Work order ${workOrderId} not found or no products assigned to merchant`
        );
      }

      // Filter only products assigned to this merchant
      const assignedProducts = workOrder.matchedProducts.filter(
        (product: MatchedProduct) => product.assignedMerchantId === merchantId
      );

      const merchantWorkOrder: MerchantWorkOrderResponseDto = {
        workOrderId: workOrder.workOrderId,
        status: workOrder.status,
        expectedStartDate: workOrder.startDate,
        expectedCompletionDate: workOrder.estimatedCompletionDate,
        assignedProducts: assignedProducts.map(product => ({
          productId: product.productId,
          productName: product.productName,
          obsBrandGoodId: product.obsBrandGoodId,
          coohomId: product.coohomId,
          workGroupName: product.workGroupName,
          workTaskName: product.workTaskName,
          targetDays: product.targetDays,
          bufferDays: product.bufferDays,
          poDays: product.poDays,
          assignedAt: product.assignedAt!,
          assignedByName: product.assignedByName!,
          poStatus: this.mapPoStatus(product.poStatus),
          poAvailable: !!(product.poData),
        })),
        totalAssignedProducts: assignedProducts.length,
        createdAt: workOrder.startDate,
      };

      this.logger.log(`Retrieved work order ${workOrderId} for merchant ${merchantId}`);
      return merchantWorkOrder;
    } catch (error) {
      this.logger.error(`Failed to get merchant work order: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get all products assigned to a merchant across all work orders
   */
  async getMerchantProducts(
    merchantId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<MerchantProductListResponseDto> {
    try {
      // Verify merchant exists
      const merchant = await this.merchantModel.findOne({ keycloakId: merchantId }).exec();
      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${merchantId} not found`);
      }

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Find all work orders with products assigned to this merchant
      const workOrders = await this.workOrderModel
        .find({
          isArchived: { $ne: true },
          'matchedProducts.assignedMerchantId': merchantId,
        })
        .lean()
        .exec();

      // Extract all assigned products
      const allAssignedProducts: (MerchantProductResponseDto & { workOrderId: string })[] = [];

      workOrders.forEach(workOrder => {
        const assignedProducts = workOrder.matchedProducts.filter(
          (product: MatchedProduct) => product.assignedMerchantId === merchantId
        );

        assignedProducts.forEach(product => {
          allAssignedProducts.push({
            workOrderId: workOrder.workOrderId,
            productId: product.productId,
            productName: product.productName,
            obsBrandGoodId: product.obsBrandGoodId,
            coohomId: product.coohomId,
            workGroupName: product.workGroupName,
            workTaskName: product.workTaskName,
            targetDays: product.targetDays,
            bufferDays: product.bufferDays,
            poDays: product.poDays,
            assignedAt: product.assignedAt!,
            assignedByName: product.assignedByName!,
            poStatus: this.mapPoStatus(product.poStatus),
            poAvailable: !!(product.poData),
          });
        });
      });

      // Sort by assignment date (newest first)
      allAssignedProducts.sort((a, b) => 
        new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime()
      );

      // Apply pagination
      const total = allAssignedProducts.length;
      const paginatedProducts = allAssignedProducts.slice(skip, skip + limit);
      const totalPages = Math.ceil(total / limit);

      this.logger.log(`Retrieved ${paginatedProducts.length} products for merchant ${merchantId}`);

      return {
        products: paginatedProducts,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error(`Failed to get merchant products: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get PO data for a specific product assigned to merchant
   * Validates merchant assignment and PO availability based on works-service status
   */
  async getMerchantProductPO(merchantId: string, productId: string): Promise<any> {
    try {
      // Find work order containing the product assigned to this merchant
      const workOrder = await this.workOrderModel
        .findOne({
          'matchedProducts.productId': productId,
          'matchedProducts.assignedMerchantId': merchantId,
          isArchived: { $ne: true },
        })
        .lean()
        .exec();

      if (!workOrder) {
        throw new NotFoundException(
          `Product ${productId} not found or not assigned to merchant`,
        );
      }

      const product = workOrder.matchedProducts.find(
        (p) => p.productId === productId && p.assignedMerchantId === merchantId,
      );

      if (!product?.poData) {
        throw new NotFoundException(`PO data not available for product ${productId}`);
      }

      // Check PO availability based on works-service status
      const workTask = workOrder.executionPlan.find(item => 
        item.type === 'workTask' && item.id === product.workTaskId
      );
      
      if (!workTask || workTask.poStatus !== 'issued') {
        throw new BadRequestException(
          `PO not yet available for download. Current status: ${workTask?.poStatus || 'pending'}. Please wait for the scheduled PO date.`
        );
      }

      this.logger.log(`PO data retrieved for product ${productId} by merchant ${merchantId}`);
      return product.poData;
    } catch (error) {
      this.logger.error(`Failed to get merchant product PO: ${error.message}`, error.stack);
      throw error;
    }
  }
}
