import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DesignOrder, DesignOrderDocument } from './schemas/design-order.schema';
import { DesignOrderQueryDto } from './dto/design-order-query.dto';
import { 
  DesignOrderResponseDto, 
  DesignOrderListResponseDto, 
  DesignOrderPaymentsResponseDto 
} from './dto/design-order-response.dto';
import { Users, UserDocument } from '../users/users.schema';

@Injectable()
export class DesignOrdersService {
  constructor(
    @InjectModel(DesignOrder.name) private designOrderModel: Model<DesignOrderDocument>,
    @InjectModel(Users.name) private usersModel: Model<UserDocument>,
  ) {}

  /**
   * Get all design orders with filtering and pagination
   */
  async findAll(query: DesignOrderQueryDto): Promise<DesignOrderListResponseDto> {
    const {
      page = 1,
      limit = 10,
      customerId,
      customerEmail,
      projectId,
      status,
      currentPaymentStage,
      isArchived = false,
      orderId,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = query;

    // Build filter object
    const filter: any = { isArchived };

    if (customerId) {
      filter.customerId = customerId;
    }

    if (customerEmail) {
      filter.customerEmail = { $regex: customerEmail, $options: 'i' };
    }

    if (projectId) {
      filter.projectId = projectId;
    }

    if (status) {
      filter.status = status;
    }

    if (currentPaymentStage) {
      filter.currentPaymentStage = currentPaymentStage;
    }

    if (orderId) {
      filter.orderId = { $regex: orderId, $options: 'i' };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortOptions: any = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute queries
    const [orders, total] = await Promise.all([
      this.designOrderModel
        .find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.designOrderModel.countDocuments(filter).exec(),
    ]);

    const totalPages = Math.ceil(total / limit);

    // Populate customer details for all orders
    const ordersWithCustomerDetails = await Promise.all(
      orders.map(async (order) => {
        const customer = await this.usersModel.findOne({ keycloakId: order.customerId }).lean().exec();
        return {
          ...order,
          customerFirstName: customer?.firstName || '',
          customerLastName: customer?.lastName || '',
          customerUsername: customer?.username || '',
        };
      })
    );

    return {
      orders: ordersWithCustomerDetails.map(order => this.mapToResponseDto(order)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get a specific design order by ID
   */
  async findOne(orderId: string): Promise<DesignOrderResponseDto> {
    const order = await this.designOrderModel
      .findOne({ orderId })
      .lean()
      .exec();

    if (!order) {
      throw new NotFoundException(`Design order with ID ${orderId} not found`);
    }

    // Populate customer details
    const customer = await this.usersModel.findOne({ keycloakId: order.customerId }).lean().exec();
    const orderWithCustomerDetails = {
      ...order,
      customerFirstName: customer?.firstName || '',
      customerLastName: customer?.lastName || '',
      customerUsername: customer?.username || '',
    };

    return this.mapToResponseDto(orderWithCustomerDetails);
  }

  /**
   * Get payment information for a specific design order
   */
  async getPayments(orderId: string): Promise<DesignOrderPaymentsResponseDto> {
    const order = await this.designOrderModel
      .findOne({ orderId })
      .select('orderId paymentStages totalAmount totalPaidAmount paymentConfiguration totalPaymentAttempts lastPaymentAttemptAt')
      .lean()
      .exec();

    if (!order) {
      throw new NotFoundException(`Design order with ID ${orderId} not found`);
    }

    return {
      orderId: order.orderId,
      paymentStages: order.paymentStages || [],
      totalAmount: order.totalAmount || 0,
      totalPaidAmount: order.totalPaidAmount || 0,
      paymentConfiguration: order.paymentConfiguration,
      totalPaymentAttempts: order.totalPaymentAttempts || 0,
      lastPaymentAttemptAt: order.lastPaymentAttemptAt,
    };
  }

  /**
   * Get design orders statistics for admin dashboard
   */
  async getStatistics() {
    const [
      totalOrders,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      totalRevenue,
      recentOrders
    ] = await Promise.all([
      this.designOrderModel.countDocuments({ isArchived: false }),
      this.designOrderModel.countDocuments({ 
        status: 'completion_payment_done', 
        isArchived: false 
      }),
      this.designOrderModel.countDocuments({ 
        status: { $nin: ['completion_payment_done', 'cancelled'] }, 
        isArchived: false 
      }),
      this.designOrderModel.countDocuments({ 
        status: 'cancelled', 
        isArchived: false 
      }),
      this.designOrderModel.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: null, total: { $sum: '$totalPaidAmount' } } }
      ]),
      this.designOrderModel
        .find({ isArchived: false })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('orderId customerEmail status totalAmount createdAt')
        .lean()
    ]);

    return {
      totalOrders,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      recentOrders: recentOrders.map(order => ({
        orderId: order.orderId,
        customerEmail: order.customerEmail,
        status: order.status,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt,
      })),
    };
  }

  /**
   * Archive/unarchive a design order
   */
  async updateArchiveStatus(orderId: string, isArchived: boolean): Promise<DesignOrderResponseDto> {
    const order = await this.designOrderModel
      .findOneAndUpdate(
        { orderId },
        { isArchived },
        { new: true }
      )
      .lean()
      .exec();

    if (!order) {
      throw new NotFoundException(`Design order with ID ${orderId} not found`);
    }

    return this.mapToResponseDto(order);
  }

  /**
   * Map database document to response DTO
   */
  private mapToResponseDto(order: any): DesignOrderResponseDto {
    return {
      orderId: order.orderId,
      customerId: order.customerId,
      customerEmail: order.customerEmail,
      customerFirstName: order.customerFirstName || '',
      customerLastName: order.customerLastName || '',
      customerUsername: order.customerUsername || '',
      projectId: order.projectId,
      status: order.status,
      designId: order.designId,
      designLink: order.designLink,
      clewId: order.clewId,
      prototypeRoomId: order.prototypeRoomId,
      designData: order.designData || {},
      orderItems: order.orderItems || [],
      totalAmount: order.totalAmount || 0,
      totalPaidAmount: order.totalPaidAmount || 0,
      currentPaymentStage: order.currentPaymentStage,
      paymentStages: order.paymentStages || [],
      paymentConfiguration: order.paymentConfiguration,
      lastPaymentAttemptAt: order.lastPaymentAttemptAt,
      totalPaymentAttempts: order.totalPaymentAttempts || 0,
      isArchived: order.isArchived || false,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
