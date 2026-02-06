import { Injectable, HttpException, HttpStatus, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PayInfo, PayInfoDocument, PayInfoWithId } from './pay-info.schema';
import { CreatePayInfoDto } from './dto/create-pay-info.dto';
import { UpdatePayInfoDto } from './dto/update-pay-info.dto';

@Injectable()
export class PayInfoService implements OnModuleInit {
  private readonly logger = new Logger(PayInfoService.name);

  constructor(
    @InjectModel(PayInfo.name) private payInfoModel: Model<PayInfoDocument>,
  ) {}

  /**
   * Initialize the system with a default pay info record if none exists
   */
  async onModuleInit() {
    try {
      const count = await this.payInfoModel.countDocuments().exec();
      
      if (count === 0) {
        this.logger.log('No pay info record found. Creating default record...');
        const defaultPayInfo = new this.payInfoModel({
          designAmount: 0,
          partialAmount: 0,
          archive: false
        });
        await defaultPayInfo.save();
        this.logger.log(`Created default pay info record with ID: ${defaultPayInfo.id}`);
      }
    } catch (error) {
      this.logger.error(`Failed to initialize pay info: ${error.message}`, error.stack);
    }
  }

  /**
   * Update the pay info values
   * @param createPayInfoDto Data for updating pay info
   */
  async create(createPayInfoDto: CreatePayInfoDto): Promise<PayInfo> {
    try {
      // Get the existing record (there should be only one)
      const existingPayInfo = await this.payInfoModel.findOne({ archive: false }).exec();
      
      if (!existingPayInfo) {
        // This should never happen due to onModuleInit, but just in case
        const newPayInfo = new this.payInfoModel(createPayInfoDto);
        return newPayInfo.save();
      }

      // Update the existing record
      const updated = await this.payInfoModel.findByIdAndUpdate(
        existingPayInfo._id,
        createPayInfoDto,
        { new: true }
      ).exec();
      
      if (!updated) {
        throw new HttpException('Failed to update pay info', HttpStatus.INTERNAL_SERVER_ERROR);
      }
      
      return updated;
    } catch (error) {
      this.logger.error(`Failed to update pay info: ${error.message}`, error.stack);
      throw new HttpException(
        `Failed to update pay info: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get the pay info record
   */
  async findAll(): Promise<PayInfo> {
    return this.getCurrent();
  }

  /**
   * Get the current pay info
   */
  async findCurrent(): Promise<PayInfo> {
    return this.getCurrent();
  }

  /**
   * Helper method to get the single pay info record
   * @private
   */
  private async getCurrent(): Promise<PayInfoWithId> {
    try {
      const currentPayInfo = await this.payInfoModel.findOne({ archive: false }).exec();

      if (!currentPayInfo) {
        // This should never happen due to onModuleInit, but just in case
        this.logger.warn('No pay info record found, creating default...');
        const defaultPayInfo = new this.payInfoModel({
          designAmount: 0,
          partialAmount: 0,
          archive: false
        });
        return defaultPayInfo.save();
      }

      return currentPayInfo;
    } catch (error) {
      this.logger.error(`Failed to fetch pay info: ${error.message}`, error.stack);
      throw new HttpException(
        `Failed to fetch pay info: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update the pay info
   * @param updatePayInfoDto Data for updating pay info
   */
  async update(updatePayInfoDto: UpdatePayInfoDto): Promise<PayInfo> {
    try {
      const currentPayInfo = await this.getCurrent();
      
      const updatedPayInfo = await this.payInfoModel
        .findByIdAndUpdate(currentPayInfo._id, updatePayInfoDto, { new: true })
        .exec();

      if (!updatedPayInfo) {
        throw new HttpException('Failed to update pay info', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      return updatedPayInfo;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to update pay info: ${error.message}`, error.stack);
      throw new HttpException(
        `Failed to update pay info: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
