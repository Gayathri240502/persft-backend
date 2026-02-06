import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkGroupsService } from '../work-groups/work-groups.service';
import { WorkTask, WorkTaskDocument } from './work-tasks.schema';
import { CreateWorkTaskDto } from './dto/create-work-task.dto';
import { UpdateWorkTaskDto } from './dto/update-work-task.dto';

@Injectable()
export class WorkTasksService {
  constructor(
    @InjectModel(WorkTask.name) private workTaskModel: Model<WorkTaskDocument>,
    private readonly workGroupsService: WorkGroupsService,
  ) {}

  /**
   * Create a new work task
   * @param createWorkTaskDto The work task data
   * @returns The created work task
   */
  async create(createWorkTaskDto: CreateWorkTaskDto): Promise<WorkTask> {
    try {
      // Check if a work task with the same name already exists and is not archived
      const existingWorkTask = await this.workTaskModel.findOne({
        name: createWorkTaskDto.name,
        archive: false,
      }).exec();

      if (existingWorkTask) {
        throw new HttpException(
          'A work task with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that the work group exists
      try {
        await this.workGroupsService.findOne(createWorkTaskDto.workGroup);
      } catch (error) {
        throw new HttpException(
          `Invalid work group: ${error.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Create new work task
      const newWorkTask = new this.workTaskModel(createWorkTaskDto);
      return await newWorkTask.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create work task: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived work tasks with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @param workGroupId Optional work group ID for filtering
   * @returns Paginated list of work tasks and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    workGroupId?: string,
  ): Promise<{ workTasks: WorkTask[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived work tasks
      const baseQuery: any = { archive: false };

      // Add work group filter if provided
      if (workGroupId) {
        baseQuery.workGroup = workGroupId;
      }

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

      // Execute query with pagination, sorting, and population
      const workTasks = await this.workTaskModel
        .find(query)
        .populate({
          path: 'workGroup',
          select: 'name',
          match: { archive: false },
        })
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.workTaskModel.countDocuments(query).exec();

      return { workTasks, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch work tasks: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a work task by ID
   * @param id The ID of the work task
   * @returns The work task if found
   */
  async findOne(id: string): Promise<WorkTask> {
    try {
      const workTask = await this.workTaskModel
        .findOne({ _id: id, archive: false })
        .populate({
          path: 'workGroup',
          select: 'name',
          match: { archive: false },
        })
        .exec();

      if (!workTask) {
        throw new HttpException(
          `Work task with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return workTask;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find work task: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a work task by ID
   * @param id The ID of the work task to update
   * @param updateWorkTaskDto The data to update
   * @returns The updated work task
   */
  async update(
    id: string,
    updateWorkTaskDto: UpdateWorkTaskDto,
  ): Promise<WorkTask> {
    try {
      // Find the work task first
      const workTask = await this.workTaskModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!workTask) {
        throw new HttpException(
          `Work task with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateWorkTaskDto.name &&
        updateWorkTaskDto.name !== workTask.name
      ) {
        const existingWorkTask = await this.workTaskModel.findOne({
          name: updateWorkTaskDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingWorkTask) {
          throw new HttpException(
            'A work task with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate that the work group exists if provided
      if (updateWorkTaskDto.workGroup) {
        try {
          await this.workGroupsService.findOne(updateWorkTaskDto.workGroup);
        } catch (error) {
          throw new HttpException(
            `Invalid work group: ${error.message}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Update the work task - only assign the fields that are provided
      if (updateWorkTaskDto.name !== undefined) workTask.name = updateWorkTaskDto.name;
      if (updateWorkTaskDto.description !== undefined) workTask.description = updateWorkTaskDto.description;
      if (updateWorkTaskDto.workGroup !== undefined) workTask.workGroup = updateWorkTaskDto.workGroup;
      if (updateWorkTaskDto.targetDays !== undefined) workTask.targetDays = updateWorkTaskDto.targetDays;
      if (updateWorkTaskDto.bufferDays !== undefined) workTask.bufferDays = updateWorkTaskDto.bufferDays;
      if (updateWorkTaskDto.poDays !== undefined) workTask.poDays = updateWorkTaskDto.poDays;

      // Save the updated work task
      return await workTask.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update work task: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a work task by ID
   * @param id The ID of the work task to delete
   * @returns The deleted work task
   */
  async remove(id: string): Promise<WorkTask> {
    try {
      // Find the work task first
      const workTask = await this.workTaskModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!workTask) {
        throw new HttpException(
          `Work task with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      workTask.archive = true;

      // Save the updated work task
      return await workTask.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete work task: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get work groups for dropdown selection in the frontend
   * @returns List of work groups with id and name
   */
  async getWorkGroupsForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const result = await this.workGroupsService.findAll(1, 1000);
      return result.workGroups.map(group => ({
        id: (group as any)._id.toString(), // Use type assertion for MongoDB _id field
        name: group.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch work groups for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
