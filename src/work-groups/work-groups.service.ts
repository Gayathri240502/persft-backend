import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkGroup, WorkGroupDocument } from './work-groups.schema';
import { CreateWorkGroupDto } from './dto/create-work-group.dto';
import { UpdateWorkGroupDto } from './dto/update-work-group.dto';

@Injectable()
export class WorkGroupsService {
  constructor(
    @InjectModel(WorkGroup.name) private workGroupModel: Model<WorkGroupDocument>,
  ) {}

  /**
   * Create a new work group
   * @param createWorkGroupDto The work group data
   * @returns The created work group
   */
  async create(createWorkGroupDto: CreateWorkGroupDto): Promise<WorkGroup> {
    try {
      // Check if a work group with the same name already exists and is not archived
      const existingWorkGroup = await this.workGroupModel.findOne({
        name: createWorkGroupDto.name,
        archive: false,
      }).exec();

      if (existingWorkGroup) {
        throw new HttpException(
          'A work group with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      const newWorkGroup = new this.workGroupModel(createWorkGroupDto);
      return await newWorkGroup.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create work group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived work groups with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of work groups and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ workGroups: WorkGroup[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived work groups
      const baseQuery = { archive: false };

      // Add search functionality if searchTerm is provided
      const searchQuery = searchTerm
        ? {
            $or: [
              { name: { $regex: searchTerm, $options: 'i' } },
              { description: { $regex: searchTerm, $options: 'i' } },
            ],
          }
        : {};

      // Combine base query with search query
      const query = { ...baseQuery, ...searchQuery };

      // Create sort object with proper typing for Mongoose
      const sort: Record<string, 1 | -1> = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      // Execute query with pagination, sorting, and projection
      const workGroups = await this.workGroupModel
        .find(query)
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.workGroupModel.countDocuments(query).exec();

      return { workGroups, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch work groups: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a work group by ID
   * @param id The ID of the work group
   * @returns The work group if found
   */
  async findOne(id: string): Promise<WorkGroup> {
    try {
      const workGroup = await this.workGroupModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!workGroup) {
        throw new HttpException(
          `Work group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return workGroup;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find work group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a work group by ID
   * @param id The ID of the work group to update
   * @param updateWorkGroupDto The data to update
   * @returns The updated work group
   */
  async update(
    id: string,
    updateWorkGroupDto: UpdateWorkGroupDto,
  ): Promise<WorkGroup> {
    try {
      // Find the work group first
      const workGroup = await this.workGroupModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!workGroup) {
        throw new HttpException(
          `Work group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateWorkGroupDto.name &&
        updateWorkGroupDto.name !== workGroup.name
      ) {
        const existingWorkGroup = await this.workGroupModel.findOne({
          name: updateWorkGroupDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingWorkGroup) {
          throw new HttpException(
            'A work group with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Update the work group - only assign the fields that are provided
      if (updateWorkGroupDto.name !== undefined) workGroup.name = updateWorkGroupDto.name;
      if (updateWorkGroupDto.description !== undefined) workGroup.description = updateWorkGroupDto.description;

      // Save the updated work group
      return await workGroup.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update work group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a work group by ID
   * @param id The ID of the work group to delete
   * @returns The deleted work group
   */
  async remove(id: string): Promise<WorkGroup> {
    try {
      // Find the work group first
      const workGroup = await this.workGroupModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!workGroup) {
        throw new HttpException(
          `Work group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      workGroup.archive = true;

      // Save the updated work group
      return await workGroup.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete work group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
