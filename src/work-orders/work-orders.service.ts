import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkOrder, WorkOrderDocument, MatchedProduct, WorkExecutionPlan, ExecutionStatus, PoStatus, WorkOrderStatus, ProductAssignmentHistory } from './schemas/work-order.schema';
import { WorkOrderQueryDto } from './dto/work-order-query.dto';
import { UpdateWorkTaskStatusDto, UpdateWorkGroupStatusDto } from './dto/update-status.dto';
import { WorkOrderResponseDto, WorkOrderListResponseDto } from './dto/work-order-response.dto';
import { AssignMerchantDto, UnassignMerchantDto, MerchantAssignmentResponseDto } from './dto/assign-merchant.dto';
import { Users, UserDocument } from '../users/users.schema';
import { Merchant, MerchantDocument } from '../merchants/schemas/merchant.schema';

@Injectable()
export class WorkOrdersService {
  private readonly logger = new Logger(WorkOrdersService.name);

  constructor(
    @InjectModel(WorkOrder.name) private workOrderModel: Model<WorkOrderDocument>,
    @InjectModel(Users.name) private usersModel: Model<UserDocument>,
    @InjectModel(Merchant.name) private merchantModel: Model<MerchantDocument>,
  ) {}

  /**
   * Get all work orders with filtering and pagination
   */
  async getAllWorkOrders(query: WorkOrderQueryDto): Promise<WorkOrderListResponseDto> {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        customerId,
        customerEmail,
        designOrderId,
        workOrderId,
        projectId,
        createdAfter,
        createdBefore,
        expectedCompletionAfter,
        expectedCompletionBefore,
        search,
        includeArchived = false,
      } = query;

      // Build filter object
      const filter: any = {};

      if (!includeArchived) {
        filter.isArchived = { $ne: true };
      }

      if (status) {
        filter.status = status;
      }

      if (customerId) {
        filter.customerId = customerId;
      }

      if (customerEmail) {
        filter.customerEmail = { $regex: customerEmail, $options: 'i' };
      }

      if (designOrderId) {
        filter.designOrderId = designOrderId;
      }

      if (workOrderId) {
        filter.workOrderId = { $regex: workOrderId, $options: 'i' };
      }

      if (projectId) {
        filter.projectId = projectId;
      }

      // Date filters
      if (createdAfter || createdBefore) {
        filter.createdAt = {};
        if (createdAfter) {
          filter.createdAt.$gte = new Date(createdAfter);
        }
        if (createdBefore) {
          filter.createdAt.$lte = new Date(createdBefore);
        }
      }

      if (expectedCompletionAfter || expectedCompletionBefore) {
        filter.expectedCompletionDate = {};
        if (expectedCompletionAfter) {
          filter.expectedCompletionDate.$gte = new Date(expectedCompletionAfter);
        }
        if (expectedCompletionBefore) {
          filter.expectedCompletionDate.$lte = new Date(expectedCompletionBefore);
        }
      }

      // Search functionality
      if (search) {
        filter.$or = [
          { workOrderId: { $regex: search, $options: 'i' } },
          { customerEmail: { $regex: search, $options: 'i' } },
          { projectName: { $regex: search, $options: 'i' } },
          { designOrderId: { $regex: search, $options: 'i' } },
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute query with pagination
      const [workOrders, total] = await Promise.all([
        this.workOrderModel
          .find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        this.workOrderModel.countDocuments(filter).exec(),
      ]);

      // Populate customer details
      const workOrdersWithCustomerDetails = await Promise.all(
        workOrders.map(async (workOrder) => {
          const customer = await this.usersModel.findOne({ keycloakId: workOrder.customerId }).lean().exec();
          return {
            ...workOrder,
            customerFirstName: customer?.firstName || '',
            customerLastName: customer?.lastName || '',
            customerUsername: customer?.username || '',
          };
        })
      );

      const totalPages = Math.ceil(total / limit);

      this.logger.log(`Retrieved ${workOrders.length} work orders (page ${page}/${totalPages})`);

      return {
        workOrders: workOrdersWithCustomerDetails as unknown as WorkOrderResponseDto[],
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error(`Failed to get work orders: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get a specific work order by ID
   */
  async getWorkOrderById(workOrderId: string): Promise<WorkOrderResponseDto> {
    try {
      const workOrder = await this.workOrderModel
        .findOne({ workOrderId, isArchived: { $ne: true } })
        .lean()
        .exec();

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      // Populate customer details
      const customer = await this.usersModel.findOne({ keycloakId: workOrder.customerId }).lean().exec();
      const workOrderWithCustomerDetails = {
        ...workOrder,
        customerFirstName: customer?.firstName || '',
        customerLastName: customer?.lastName || '',
        customerUsername: customer?.username || '',
      };

      this.logger.log(`Retrieved work order: ${workOrderId}`);
      return workOrderWithCustomerDetails as unknown as WorkOrderResponseDto;
    } catch (error) {
      this.logger.error(`Failed to get work order ${workOrderId}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update work task status
   */
  async updateWorkTaskStatus(
    workOrderId: string,
    workGroupId: string,
    workTaskId: string,
    updateDto: UpdateWorkTaskStatusDto,
    updatedBy: string,
  ): Promise<WorkOrderResponseDto> {
    try {
      const workOrder = await this.workOrderModel.findOne({ 
        workOrderId, 
        isArchived: { $ne: true } 
      });

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      // Find the work task in flat execution plan
      const workTask = workOrder.executionPlan.find(item => 
        item.type === 'workTask' && item.id === workTaskId
      );
      if (!workTask) {
        throw new NotFoundException(`Work task with ID ${workTaskId} not found in work order`);
      }

      // Update work task
      workTask.status = updateDto.status as any; // ExecutionStatus compatible with WorkOrderStatus
      if (updateDto.actualStartDate) {
        workTask.actualStartDate = new Date(updateDto.actualStartDate);
      }
      if (updateDto.actualEndDate) {
        workTask.actualEndDate = new Date(updateDto.actualEndDate);
      }
      // Note: notes, lastUpdatedBy, lastUpdatedAt are not part of WorkExecutionPlan interface
      // These would need to be added to the interface or handled differently

      // Mark executionPlan as modified so Mongoose detects the changes
      workOrder.markModified('executionPlan');

      // Update work group status based on task statuses (if task has a parent work group)
      if (workTask.parentWorkGroupId) {
        this.updateWorkGroupStatusBasedOnTasks(workOrder, workTask.parentWorkGroupId);
      }

      // Update overall work order status
      this.updateOverallWorkOrderStatus(workOrder);

      // Save the work order
      await workOrder.save();

      this.logger.log(`Updated work task ${workTaskId} status to ${updateDto.status} by ${updatedBy}`);

      return workOrder.toObject() as unknown as WorkOrderResponseDto;
    } catch (error) {
      this.logger.error(`Failed to update work task status: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update work group status
   */
  async updateWorkGroupStatus(
    workOrderId: string,
    workGroupId: string,
    updateDto: UpdateWorkGroupStatusDto,
    updatedBy: string,
  ): Promise<WorkOrderResponseDto> {
    try {
      const workOrder = await this.workOrderModel.findOne({ 
        workOrderId, 
        isArchived: { $ne: true } 
      });

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      // Find the work group in flat execution plan
      const workGroup = workOrder.executionPlan.find(item => 
        item.type === 'workGroup' && item.id === workGroupId
      );
      if (!workGroup) {
        throw new NotFoundException(`Work group with ID ${workGroupId} not found in work order`);
      }

      // Update work group
      workGroup.status = updateDto.status as any; // ExecutionStatus compatible with WorkOrderStatus
      if (updateDto.actualStartDate) {
        workGroup.actualStartDate = new Date(updateDto.actualStartDate);
      }
      if (updateDto.actualEndDate) {
        workGroup.actualEndDate = new Date(updateDto.actualEndDate);
      }
      // Note: notes, lastUpdatedBy, lastUpdatedAt are not part of WorkExecutionPlan interface
      // These would need to be added to the interface or handled differently

      // Mark executionPlan as modified so Mongoose detects the changes
      workOrder.markModified('executionPlan');

      // If work group is marked as completed, mark all tasks as completed
      if (updateDto.status === WorkOrderStatus.COMPLETED) {
        const workTasks = workOrder.executionPlan.filter(item => 
          item.type === 'workTask' && item.parentWorkGroupId === workGroupId
        );
        workTasks.forEach(task => {
          task.status = 'completed' as any;
          // Note: lastUpdatedBy, lastUpdatedAt are not part of WorkExecutionPlan interface
        });
      }

      // Update overall work order status
      this.updateOverallWorkOrderStatus(workOrder);

      // Save the work order
      await workOrder.save();

      this.logger.log(`Updated work group ${workGroupId} status to ${updateDto.status} by ${updatedBy}`);

      return workOrder.toObject() as unknown as WorkOrderResponseDto;
    } catch (error) {
      this.logger.error(`Failed to update work group status: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Assign a merchant to a specific product in a work order
   */
  async assignMerchantToProduct(
    workOrderId: string,
    productId: string,
    assignDto: AssignMerchantDto,
    assignedBy: string,
  ): Promise<MerchantAssignmentResponseDto> {
    try {
      const workOrder = await this.workOrderModel.findOne({ 
        workOrderId, 
        isArchived: { $ne: true } 
      });

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      // Find the product in matched products
      const productIndex = workOrder.matchedProducts.findIndex(
        product => product.productId === productId
      );

      if (productIndex === -1) {
        throw new NotFoundException(`Product with ID ${productId} not found in work order`);
      }

      // Verify merchant exists
      const merchant = await this.merchantModel.findOne({ keycloakId: assignDto.merchantId }).exec();
      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${assignDto.merchantId} not found`);
      }

      // Get merchant user details
      const merchantUser = await this.usersModel.findOne({ keycloakId: assignDto.merchantId }).exec();
      if (!merchantUser) {
        throw new NotFoundException(`Merchant user with ID ${assignDto.merchantId} not found`);
      }

      // Get admin user details
      const adminUser = await this.usersModel.findOne({ keycloakId: assignedBy }).exec();
      const adminName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : assignedBy;
      const merchantName = `${merchantUser.firstName} ${merchantUser.lastName}`;

      const product = workOrder.matchedProducts[productIndex];

      // Check if product is already assigned to this merchant
      if (product.assignedMerchantId === assignDto.merchantId) {
        throw new BadRequestException(`Product is already assigned to this merchant`);
      }

      // If product is assigned to another merchant, unassign first
      if (product.assignedMerchantId) {
        // Add unassignment to history
        const unassignHistory: ProductAssignmentHistory = {
          action: 'unassigned',
          merchantId: product.assignedMerchantId,
          merchantName: merchantName || 'Unknown',
          assignedBy,
          assignedByName: adminName,
          timestamp: new Date(),
          notes: `Auto-unassigned due to reassignment to ${merchantName}`,
        };
        product.assignmentHistory.push(unassignHistory);
      }

      // Assign the merchant
      product.assignedMerchantId = assignDto.merchantId;
      product.assignedAt = new Date();
      // assignedBy is stored in assignment history
      product.assignedByName = adminName;

      // Initialize assignment history if not exists
      if (!product.assignmentHistory) {
        product.assignmentHistory = [];
      }

      // Add assignment to history
      const assignmentHistory: ProductAssignmentHistory = {
        action: 'assigned',
        merchantId: assignDto.merchantId,
        merchantName,
        assignedBy,
        assignedByName: adminName,
        timestamp: new Date(),
        notes: assignDto.notes,
      };
      product.assignmentHistory.push(assignmentHistory);

      // Initialize PO status if not set
      if (!product.poStatus) {
        product.poStatus = PoStatus.NOT_GENERATED;
      }

      // Mark the array as modified
      workOrder.markModified('matchedProducts');

      // Save the work order
      await workOrder.save();

      this.logger.log(`Assigned merchant ${merchantName} to product ${product.productName} in work order ${workOrderId}`);

      return {
        success: true,
        message: 'Merchant successfully assigned to product',
        productAssignment: {
          productId: product.productId,
          productName: product.productName,
          assignedMerchantId: product.assignedMerchantId,
          assignedAt: product.assignedAt,
          assignedByName: product.assignedByName,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to assign merchant to product: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Unassign a merchant from a specific product in a work order
   */
  async unassignMerchantFromProduct(
    workOrderId: string,
    productId: string,
    unassignDto: UnassignMerchantDto,
    unassignedBy: string,
  ): Promise<MerchantAssignmentResponseDto> {
    try {
      const workOrder = await this.workOrderModel.findOne({ 
        workOrderId, 
        isArchived: { $ne: true } 
      });

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      // Find the product in matched products
      const productIndex = workOrder.matchedProducts.findIndex(
        product => product.productId === productId
      );

      if (productIndex === -1) {
        throw new NotFoundException(`Product with ID ${productId} not found in work order`);
      }

      const product = workOrder.matchedProducts[productIndex];

      // Check if product is assigned
      if (!product.assignedMerchantId) {
        throw new BadRequestException(`Product is not assigned to any merchant`);
      }

      // Get admin user details
      const adminUser = await this.usersModel.findOne({ keycloakId: unassignedBy }).exec();
      const adminName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : unassignedBy;

      // Store current assignment details for history
      const currentMerchantId = product.assignedMerchantId;
      const currentMerchantName = 'Unknown'; // Merchant name stored in assignment history

      // Add unassignment to history
      if (!product.assignmentHistory) {
        product.assignmentHistory = [];
      }

      const unassignmentHistory: ProductAssignmentHistory = {
        action: 'unassigned',
        merchantId: currentMerchantId,
        merchantName: currentMerchantName,
        assignedBy: unassignedBy,
        assignedByName: adminName,
        timestamp: new Date(),
        notes: unassignDto.notes,
      };
      product.assignmentHistory.push(unassignmentHistory);

      // Clear assignment fields
      product.assignedMerchantId = undefined;
      product.assignedAt = undefined;
      product.assignedByName = undefined;

      // Mark the array as modified
      workOrder.markModified('matchedProducts');

      // Save the work order
      await workOrder.save();

      this.logger.log(`Unassigned merchant ${currentMerchantName} from product ${product.productName} in work order ${workOrderId}`);

      return {
        success: true,
        message: 'Merchant successfully unassigned from product',
        productAssignment: {
          productId: product.productId,
          productName: product.productName,
          assignedMerchantId: undefined,
          assignedAt: undefined,
          assignedByName: undefined,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to unassign merchant from product: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get all merchant assignments for a work order
   */
  async getMerchantAssignments(workOrderId: string): Promise<any> {
    try {
      const workOrder = await this.workOrderModel.findOne({ 
        workOrderId, 
        isArchived: { $ne: true } 
      }).lean().exec();

      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      const assignedProducts = workOrder.matchedProducts.filter(
        product => product.assignedMerchantId
      );

      const assignments = assignedProducts.map(product => ({
        productId: product.productId,
        productName: product.productName,
        obsBrandGoodId: product.obsBrandGoodId,
        assignedMerchantId: product.assignedMerchantId,
        assignedAt: product.assignedAt,
        assignedByName: product.assignedByName,
        poStatus: product.poStatus || PoStatus.NOT_GENERATED,
        assignmentHistory: product.assignmentHistory || [],
      }));

      return {
        workOrderId,
        totalProducts: workOrder.matchedProducts.length,
        assignedProducts: assignments.length,
        unassignedProducts: workOrder.matchedProducts.length - assignments.length,
        assignments,
      };
    } catch (error) {
      this.logger.error(`Failed to get merchant assignments: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Archive a work order
   */
  async archiveWorkOrder(workOrderId: string, archivedBy: string): Promise<void> {
    try {
      const result = await this.workOrderModel.updateOne(
        { workOrderId },
        { 
          isArchived: true,
          lastUpdatedBy: archivedBy,
          lastUpdatedAt: new Date(),
        }
      );

      if (result.matchedCount === 0) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      this.logger.log(`Archived work order ${workOrderId} by ${archivedBy}`);
    } catch (error) {
      this.logger.error(`Failed to archive work order ${workOrderId}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Generate and store PO data for a specific product
   * PO is created with PENDING status - works-service will update to ISSUED when timing allows
   */
  async generatePOData(
    workOrderId: string,
    productId: string,
    generatedBy: string,
  ): Promise<any> {
    try {
      const workOrder = await this.workOrderModel.findOne({ workOrderId, isArchived: { $ne: true } });
      if (!workOrder) {
        throw new NotFoundException(`Work order ${workOrderId} not found`);
      }

      const productIndex = workOrder.matchedProducts.findIndex(product => product.productId === productId);
      if (productIndex === -1) {
        throw new NotFoundException(`Product ${productId} not found in work order`);
      }

      const product = workOrder.matchedProducts[productIndex];
      if (!product.assignedMerchantId) {
        throw new BadRequestException('Product must be assigned to a merchant before generating PO');
      }

      // Check if PO already exists
      if (product.poData) {
        throw new BadRequestException('PO already exists for this product');
      }

      // Get merchant details
      const merchant = await this.merchantModel.findOne({ keycloakId: product.assignedMerchantId }).exec();
      if (!merchant) {
        throw new NotFoundException('Assigned merchant not found');
      }

      // Get customer details for work order context
      const customer = await this.usersModel.findOne({ keycloakId: workOrder.customerId }).exec();
      const customerName = customer ? `${customer.firstName} ${customer.lastName}` : 'Unknown Customer';

      // Generate PO number
      const timestamp = Date.now();
      const poNumber = `PO-${workOrderId}-${productId.slice(-6)}-${timestamp}`;

      // Create PO data structure
      const poData = {
        poNumber,
        generatedBy: 'work-orders-service',
        generatedAt: new Date(),
        items: [
          {
            productId: product.productId,
            name: product.productName,
            obsBrandGoodId: product.obsBrandGoodId,
            coohomId: product.coohomId,
            workGroup: product.workGroupName,
            workTask: product.workTaskName,
            quantity: 1, // Default quantity
            targetDays: product.targetDays,
            bufferDays: product.bufferDays,
            poDays: product.poDays,
          }
        ],
        totalAmount: 0, // To be calculated based on merchant pricing
        merchantDetails: {
          businessName: merchant.businessName,
          address: merchant.address || '',
          contactInfo: `Business: ${merchant.businessName}`,
        },
        workOrderDetails: {
          workOrderId: workOrder.workOrderId,
          customerName, // No sensitive customer details
          projectName: 'N/A', // Project name not available in current schema
          expectedStartDate: workOrder.startDate,
          expectedCompletionDate: workOrder.estimatedCompletionDate,
        },
        metadata: {
          generatedBy,
          generatedAt: new Date(),
          version: '1.0',
        }
      };

      // Store PO data in the product with PENDING status
      // works-service will update poStatus to 'issued' when timing allows
      product.poData = poData;
      product.poStatus = PoStatus.NOT_GENERATED; // Will be updated by works-service

      // Mark the document as modified and save
      workOrder.markModified('matchedProducts');
      await workOrder.save();

      this.logger.log(`Generated PO data for product ${productId} in work order ${workOrderId} - Status: PENDING (awaiting works-service approval)`);
      return poData;
    } catch (error) {
      this.logger.error(`Failed to generate PO data: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get PO data for a specific product
   * Validates that PO is available based on works-service status
   */
  async getPOData(workOrderId: string, productId: string): Promise<any> {
    try {
      const workOrder = await this.workOrderModel.findOne({ workOrderId, isArchived: { $ne: true } }).lean().exec();
      if (!workOrder) {
        throw new NotFoundException(`Work order ${workOrderId} not found`);
      }

      const product = workOrder.matchedProducts.find(p => p.productId === productId);
      if (!product) {
        throw new NotFoundException(`Product ${productId} not found in work order`);
      }

      if (!product.poData) {
        throw new NotFoundException(`PO data not available for product ${productId}`);
      }

      // Check if PO is available based on works-service status
      const workTask = workOrder.executionPlan.find(item => 
        item.type === 'workTask' && item.id === product.workTaskId
      );
      
      if (!workTask || workTask.poStatus !== 'issued') {
        throw new BadRequestException(
          `PO not yet available. Current status: ${workTask?.poStatus || 'pending'}`
        );
      }

      return product.poData;
    } catch (error) {
      this.logger.error(`Failed to get PO data: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update work group status based on its tasks
   */
  private updateWorkGroupStatusBasedOnTasks(workOrder: any, workGroupId: string): void {
    // Find the work group in flat execution plan
    const workGroup = workOrder.executionPlan.find(item => 
      item.type === 'workGroup' && item.id === workGroupId
    );
    
    if (!workGroup) {
      return;
    }

    // Find all tasks belonging to this work group
    const workTasks = workOrder.executionPlan.filter(item => 
      item.type === 'workTask' && item.parentWorkGroupId === workGroupId
    );
    
    if (workTasks.length === 0) {
      return;
    }

    const taskStatuses = workTasks.map(task => task.status);

    // If any task is in progress, group is in progress
    if (taskStatuses.includes('inprogress' as any)) {
      workGroup.status = 'inprogress' as any;
    }
    // If all tasks are completed, group is completed
    else if (taskStatuses.every(status => status === 'completed')) {
      workGroup.status = 'completed' as any;
    }
    // If any task is started, group is started (unless already in progress)
    else if (taskStatuses.includes('started' as any) && workGroup.status === 'pending') {
      workGroup.status = 'started' as any;
    }
    // If any task is delayed, group might be delayed
    else if (taskStatuses.includes('delayed' as any)) {
      workGroup.status = 'delayed' as any;
    }
  }

  /**
   * Update overall work order status based on work groups
   */
  private updateOverallWorkOrderStatus(workOrder: any): void {
    // Get only work groups from flat execution plan
    const workGroups = workOrder.executionPlan.filter(item => item.type === 'workGroup');
    const groupStatuses = workGroups.map(group => group.status);
    
    if (groupStatuses.length === 0) {
      return;
    }

    // If any group is in progress, order is active
    if (groupStatuses.includes('inprogress' as any)) {
      workOrder.status = WorkOrderStatus.ACTIVE;
    }
    // If all groups are completed, order is completed
    else if (groupStatuses.every(status => status === 'completed')) {
      workOrder.status = WorkOrderStatus.COMPLETED;
    }
    // If any group is started, order is active (unless already active)
    else if (groupStatuses.includes('started' as any) && workOrder.status === WorkOrderStatus.PENDING) {
      workOrder.status = WorkOrderStatus.ACTIVE;
    }
    // If any group is delayed, order might be cancelled (no DELAYED status in new enum)
    else if (groupStatuses.includes('delayed' as any)) {
      workOrder.status = WorkOrderStatus.CANCELLED;
    }
  }
}
