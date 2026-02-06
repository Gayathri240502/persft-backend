import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DesignPayment, DesignPaymentDocument } from './design-payments.schema';
import { DesignPaymentResponseDto } from './dto/design-payment.dto';
import { DesignPaymentQueryDto } from './dto/design-payment-query.dto';

@Injectable()
export class DesignPaymentsService {
  private readonly logger = new Logger(DesignPaymentsService.name);

  constructor(
    @InjectModel(DesignPayment.name) private designPaymentModel: Model<DesignPaymentDocument>,
  ) {}

  /**
   * Find all design payments with pagination, sorting, filtering, and search
   * Returns detailed information including customer and project details
   */
  async findAll(
    queryDto: DesignPaymentQueryDto,
  ): Promise<{ payments: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const {
      page = 1,
      limit = 10,
      sortField = 'createdAt',
      sortOrder = 'desc',
      customerId,
      projectId,
      isValid,
      search,
    } = queryDto;
    try {
      // Build aggregation pipeline for search with Users lookup
      const pipeline: any[] = [];

      // Match stage for basic filters
      const matchStage: any = {};
      if (customerId) matchStage.customerId = customerId;
      if (projectId) matchStage.projectId = projectId;
      if (isValid !== undefined) matchStage.isValid = isValid;

      if (Object.keys(matchStage).length > 0) {
        pipeline.push({ $match: matchStage });
      }

      // Lookup stage to join with Users collection
      pipeline.push({
        $lookup: {
          from: 'users',
          localField: 'customerId',
          foreignField: 'keycloakId',
          as: 'customerData',
        },
      });

      // Add computed fields for easier searching
      pipeline.push({
        $addFields: {
          customer: { $arrayElemAt: ['$customerData', 0] },
          customerFullName: {
            $concat: [
              { $ifNull: [{ $arrayElemAt: ['$customerData.firstName', 0] }, ''] },
              ' ',
              { $ifNull: [{ $arrayElemAt: ['$customerData.lastName', 0] }, ''] },
            ],
          },
        },
      });

      // Search stage if search term is provided
      if (search && search.trim()) {
        const searchRegex = { $regex: search.trim(), $options: 'i' };
        pipeline.push({
          $match: {
            $or: [
              { 'customer.username': searchRegex },
              { 'customer.firstName': searchRegex },
              { 'customer.lastName': searchRegex },
              { 'customer.email': searchRegex },
              { customerFullName: searchRegex },
              { projectName: searchRegex },
              { orderId: searchRegex },
              { paymentId: searchRegex },
            ],
          },
        });
      }

      // Get total count for pagination
      const countPipeline = [...pipeline, { $count: 'total' }];
      const countResult = await this.designPaymentModel.aggregate(countPipeline).exec();
      const total = countResult.length > 0 ? countResult[0].total : 0;

      // Add sorting, pagination, and projection
      const sortStage: any = {};
      sortStage[sortField] = sortOrder === 'asc' ? 1 : -1;
      pipeline.push({ $sort: sortStage });
      pipeline.push({ $skip: (page - 1) * limit });
      pipeline.push({ $limit: limit });

      // Project final structure
      pipeline.push({
        $project: {
          _id: { $toString: '$_id' },
          customerId: 1,
          projectId: 1,
          projectName: 1,
          amount: 1,
          orderId: 1,
          paymentId: 1,
          signature: 1,
          validUntil: 1,
          isValid: 1,
          createdAt: 1,
          updatedAt: 1,
          customer: {
            id: '$customerId',
            fullName: {
              $trim: {
                input: {
                  $concat: [
                    { $ifNull: ['$customer.firstName', ''] },
                    ' ',
                    { $ifNull: ['$customer.lastName', ''] },
                  ],
                },
              },
            },
            username: { $ifNull: ['$customer.username', ''] },
            email: { $ifNull: ['$customer.email', ''] },
            phone: { $ifNull: ['$customer.phone', ''] },
          },
          project: {
            id: { $ifNull: ['$projectId', ''] },
            name: { $ifNull: ['$projectName', 'Unknown Project'] },
          },
        },
      });

      // Execute aggregation
      const payments = await this.designPaymentModel.aggregate(pipeline).exec();

      // Handle case where customer data is missing
      const enhancedPayments = payments.map((payment: any) => ({
        ...payment,
        customer: {
          ...payment.customer,
          fullName: payment.customer.fullName || 'Unknown Customer',
        },
      }));

      const totalPages = Math.ceil(total / limit);

      this.logger.log(`Retrieved ${payments.length} design payments (${total} total) with search: "${search || 'none'}"`);;

      return {
        payments: enhancedPayments,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch design payments: ${error.message}`);
      throw new HttpException(
        `Failed to fetch design payments: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a single design payment by ID
   * Returns detailed information including customer and project details
   */
  async findOne(id: string): Promise<any> {
    try {
      // Find the payment by ID (no need to populate projectId as it's now a string)
      const payment = await this.designPaymentModel
        .findById(id)
        .lean()
        .exec();

      if (!payment) {
        throw new HttpException('Design payment not found', HttpStatus.NOT_FOUND);
      }

      // Fetch customer details
      const userModel = this.designPaymentModel.db.model('Users');
      const customer: any = await userModel
        .findOne({ keycloakId: payment.customerId })
        .select('firstName lastName email phone')
        .lean()
        .exec();

      // Enhance payment with customer and project details
      return {
        _id: payment._id?.toString(),
        customerId: payment.customerId,
        projectId: payment.projectId ? (payment.projectId as any)?._id?.toString() || payment.projectId : payment.projectId,
        amount: payment.amount,
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        signature: payment.signature,
        validUntil: payment.validUntil,
        isValid: payment.isValid,
        createdAt: (payment as any).createdAt,
        updatedAt: (payment as any).updatedAt,
        customer: customer ? {
          id: payment.customerId,
          fullName: `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim(),
          email: customer?.email || '',
          phone: customer?.phone || '',
        } : {
          id: payment.customerId,
          fullName: 'Unknown Customer',
          email: '',
          phone: '',
        },
        project: {
          id: payment.projectId || '',
          name: payment.projectName || 'Unknown Project',
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to fetch design payment: ${error.message}`);
      throw new HttpException(
        `Failed to fetch design payment: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
