import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkGroupsService } from '../work-groups/work-groups.service';
import { WorkTasksService } from '../work-tasks/work-tasks.service';
import { Works, WorksDocument } from './works.schema';
import { WorkGroup, WorkGroupDocument } from '../work-groups/work-groups.schema';
import { WorkTask, WorkTaskDocument } from '../work-tasks/work-tasks.schema';

// Custom interfaces for response formatting
interface WorkTaskResponse {
  _id?: any;
  name?: string;
  description?: string;
  targetDays?: number;
  bufferDays?: number;
  poDays?: number;
}

interface WorkTaskItemResponse {
  _id: any;
  order: number;
  workTask?: string | WorkTaskResponse;
}

interface WorkGroupResponse {
  _id?: any;
  name?: string;
  description?: string;
}

interface WorkGroupItemResponse {
  _id: any;
  order: number;
  workGroup?: string | WorkGroupResponse;
  workTasks: WorkTaskItemResponse[];
}

interface WorksResponse {
  _id: any;
  name: string;
  description: string;
  archive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  workGroups: WorkGroupItemResponse[];
}
import { CreateWorksDto } from './dto/create-works.dto';
import { UpdateWorksDto } from './dto/update-works.dto';

@Injectable()
export class WorksService {
  constructor(
    @InjectModel(Works.name) private worksModel: Model<WorksDocument>,
    @InjectModel(WorkGroup.name) private workGroupModel: Model<WorkGroupDocument>,
    @InjectModel(WorkTask.name) private workTaskModel: Model<WorkTaskDocument>,
    private readonly workGroupsService: WorkGroupsService,
    private readonly workTasksService: WorkTasksService,
  ) {}

  /**
   * Create a new works record - only one can exist at a time
   * @param createWorksDto The works data
   * @returns The created works record
   */
  async create(createWorksDto: CreateWorksDto): Promise<Works> {
    try {
      // Check if a works record already exists and is not archived
      const existingWorks = await this.worksModel
        .findOne({ archive: false })
        .exec();

      if (existingWorks) {
        throw new HttpException(
          'A works record already exists. Archive the existing one before creating a new one.',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate work groups and tasks
      await this.validateWorkGroups(createWorksDto.workGroups);
      
      
      // Explicitly structure the document to ensure nested objects are properly saved
      const worksData = {
        name: createWorksDto.name,
        description: createWorksDto.description,
        workGroups: createWorksDto.workGroups.map(group => ({
          workGroup: group.workGroup,  // Store the workGroup reference directly
          order: group.order,
          workTasks: group.workTasks ? group.workTasks.map(task => ({
            workTask: task.workTask,  // Store the workTask reference directly
            order: task.order
          })) : []
        })),
        archive: false
      };
      
      // Use the native MongoDB collection for direct insertion to avoid Mongoose schema issues
      const db = this.worksModel.db;
      const worksCollection = db.collection('works');
      const result = await worksCollection.insertOne(worksData);
      
      // Fetch the newly created document to return
      const newWorks = await this.worksModel.findById(result.insertedId).exec();
      
      if (!newWorks) {
        throw new HttpException(
          'Failed to retrieve the created works record',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
      
      return newWorks;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create works: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get the current works record
   * @returns The works record if found
   */
  async findCurrent(): Promise<any> {
    try {
      // Get the works data directly using the native driver for more complete debug info
      const db = this.worksModel.db;
      const worksCollection = db.collection('works');
      const works = await worksCollection.findOne({ archive: false });
      

      if (!works) {
        throw new HttpException(
          'No works record found',
          HttpStatus.NOT_FOUND,
        );
      }
      
      // Return the document directly without transformation to preserve all nested structures
      // This ensures workTasks are properly returned if they exist in the database
      return works;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find works: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update the current works record
   * @param updateWorksDto The data to update
   * @returns The updated works record
   */
  async update(updateWorksDto: UpdateWorksDto): Promise<Works> {
    try {
      // Get direct access to MongoDB collection for reliable updating
      const db = this.worksModel.db;
      const worksCollection = db.collection('works');
      
      // Find current works document
      const works = await worksCollection.findOne({ archive: false });

      if (!works) {
        throw new HttpException(
          'No works record found to update',
          HttpStatus.NOT_FOUND,
        );
      }

      // Validate work groups and tasks if provided
      if (updateWorksDto.workGroups) {
        await this.validateWorkGroups(updateWorksDto.workGroups);
      }

      // Prepare update object with only the fields that are provided
      const updateObj: any = {};
      if (updateWorksDto.name !== undefined) updateObj.name = updateWorksDto.name;
      if (updateWorksDto.description !== undefined) updateObj.description = updateWorksDto.description;
      
      // Handle workGroups with special attention to nested workTasks
      if (updateWorksDto.workGroups !== undefined) {
        // Log the incoming data for debugging
        
        // Create a properly structured workGroups array
        updateObj.workGroups = updateWorksDto.workGroups.map(group => ({
          workGroup: group.workGroup,  // Store the workGroup reference directly
          order: group.order,
          workTasks: group.workTasks ? group.workTasks.map(task => ({
            workTask: task.workTask,  // Store the workTask reference directly
            order: task.order
          })) : []
        }));
      }

      // Set the updated timestamp
      updateObj.updatedAt = new Date();
      
      
      // Update directly in MongoDB to bypass any Mongoose validation issues
      const result = await worksCollection.updateOne(
        { _id: works._id },
        { $set: updateObj }
      );
      
      
      // Return the updated document
      const updatedWorks = await worksCollection.findOne({ _id: works._id });
      return updatedWorks as any;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update works: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete (archive) the current works record
   * @returns The deleted works record
   */
  async remove(): Promise<Works> {
    try {
      // Find the current works record
      const works = await this.worksModel
        .findOne({ archive: false })
        .exec();

      if (!works) {
        throw new HttpException(
          'No works record found to delete',
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      works.archive = true;

      // Save the updated works record
      return await works.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete works: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all work groups and their tasks for selection
   * @returns Hierarchical structure of work groups and tasks
   */
  async getWorkGroupsAndTasks(): Promise<any[]> {
    try {
      // Get all non-archived work groups
      const workGroups = await this.workGroupsService.findAll(1, 1000);
      
      // Create a result array with work groups and their tasks
      const result: Array<{id: string; name: string; tasks: Array<{id: string; name: string}>}> = [];
      
      // Process each work group
      for (const workGroup of workGroups.workGroups) {
        const workGroupId = (workGroup as any)._id.toString();
        const workGroupName = workGroup.name;
        
        // Get tasks for this work group
        const workTasks = await this.workTasksService.findAll(
          1, 1000, 'name', 'asc', undefined, workGroupId
        );
        
        // Map tasks to a simplified structure
        const tasksFormatted = workTasks.workTasks.map(task => ({
          id: (task as any)._id.toString(),
          name: task.name
        }));
        
        // Add work group with its tasks to the result
        result.push({
          id: workGroupId,
          name: workGroupName,
          tasks: tasksFormatted
        });
      }
      
      return result;
    } catch (error) {
      throw new HttpException(
        `Failed to fetch work groups and tasks: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate work groups and tasks
   * @param workGroups Array of work group items
   */
  private async validateWorkGroups(workGroups: any[]): Promise<void> {
    // Check if the work groups array is empty
    if (!workGroups || workGroups.length === 0) {
      throw new HttpException(
        'Works must contain at least one work group',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Check for duplicate work groups
    const workGroupIds = workGroups.map(wg => wg.workGroup);
    const uniqueWorkGroupIds = new Set(workGroupIds);
    
    if (uniqueWorkGroupIds.size !== workGroupIds.length) {
      throw new HttpException(
        'Duplicate work groups are not allowed',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Check for duplicate order values in work groups
    const workGroupOrders = workGroups.map(wg => wg.order);
    const uniqueWorkGroupOrders = new Set(workGroupOrders);
    
    if (uniqueWorkGroupOrders.size !== workGroupOrders.length) {
      throw new HttpException(
        'Duplicate work group order values are not allowed',
        HttpStatus.BAD_REQUEST,
      );
    }
    
    // Validate continuous order values for work groups (0, 1, 2, ..., n-1)
    const sortedGroupOrders = [...workGroupOrders].sort((a, b) => a - b);
    for (let i = 0; i < sortedGroupOrders.length; i++) {
      if (sortedGroupOrders[i] !== i) {
        throw new HttpException(
          `Work group orders must be continuous starting from 0. Missing order: ${i}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    // Validate each work group and its tasks
    for (const workGroup of workGroups) {
      // Validate that the work group exists
      try {
        await this.workGroupsService.findOne(workGroup.workGroup);
      } catch (error) {
        throw new HttpException(
          `Work group with id ${workGroup.workGroup} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Skip task validation if tasks are empty
      if (!workGroup.workTasks || workGroup.workTasks.length === 0) {
        continue;
      }

      // Check for duplicate tasks in the work group
      const taskIds = workGroup.workTasks.map(task => task.workTask);
      const uniqueTaskIds = new Set(taskIds);
      
      if (uniqueTaskIds.size !== taskIds.length) {
        throw new HttpException(
          `Duplicate tasks are not allowed in work group ${workGroup.workGroup}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check for duplicate order values in tasks
      const taskOrders = workGroup.workTasks.map(task => task.order);
      const uniqueTaskOrders = new Set(taskOrders);
      
      if (uniqueTaskOrders.size !== taskOrders.length) {
        throw new HttpException(
          `Duplicate task order values are not allowed in work group ${workGroup.workGroup}`,
          HttpStatus.BAD_REQUEST,
        );
      }
      
      // Validate continuous order values for tasks (0, 1, 2, ..., n-1)
      const sortedTaskOrders = [...taskOrders].sort((a, b) => a - b);
      for (let i = 0; i < sortedTaskOrders.length; i++) {
        if (sortedTaskOrders[i] !== i) {
          throw new HttpException(
            `Task orders must be continuous starting from 0 in work group ${workGroup.workGroup}. Missing order: ${i}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate each task
      for (const task of workGroup.workTasks) {
        try {
          // Verify task exists and belongs to the correct work group
          const taskDoc = await this.workTasksService.findOne(task.workTask);
          
          // Ensure the task belongs to this work group
          const taskWorkGroup = (taskDoc as any).workGroup;
          const taskWorkGroupId = typeof taskWorkGroup === 'object' ? 
            taskWorkGroup._id.toString() : taskWorkGroup.toString();
          
          if (taskWorkGroupId !== workGroup.workGroup) {
            throw new HttpException(
              `Task ${task.workTask} does not belong to work group ${workGroup.workGroup}`,
              HttpStatus.BAD_REQUEST,
            );
          }
        } catch (error) {
          throw new HttpException(
            `Task with id ${task.workTask} does not exist, is archived, or does not belong to the specified work group`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }
    }
  }
}
