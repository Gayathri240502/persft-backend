import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResidenceType, ResidenceTypeDocument } from './residence-types.schema';
import { CreateResidenceTypeDto } from './dto/create-residence-type.dto';
import { UpdateResidenceTypeDto } from './dto/update-residence-type.dto';

@Injectable()
export class ResidenceTypesService {
  constructor(
    @InjectModel(ResidenceType.name)
    private residenceTypeModel: Model<ResidenceTypeDocument>,
  ) {}

  /**
   * Create a new residence type
   * @param createResidenceTypeDto The residence type data
   * @returns The created residence type
   */
  async create(createResidenceTypeDto: CreateResidenceTypeDto): Promise<ResidenceType> {
    try {
      // Check if a residence type with the same name already exists and is not archived
      const existingResidenceType = await this.residenceTypeModel.findOne({
        name: createResidenceTypeDto.name,
        archive: false,
      }).exec();

      if (existingResidenceType) {
        throw new HttpException(
          'A residence type with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      const newResidenceType = new this.residenceTypeModel(createResidenceTypeDto);
      return await newResidenceType.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create residence type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived residence types with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of residence types and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ residenceTypes: ResidenceType[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived residence types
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
      const residenceTypes = await this.residenceTypeModel
        .find(query)
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.residenceTypeModel.countDocuments(query).exec();

      return { residenceTypes, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch residence types: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get a list of all residence types (id and name only) for dropdown selection
   * @returns List of residence types with id and name only
   */
  async findAllForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const residenceTypes = await this.residenceTypeModel
        .find({ archive: false })
        .select('_id name')
        .lean()
        .exec();

      return residenceTypes.map(type => ({
        id: type._id.toString(),
        name: type.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch residence types for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a residence type by ID
   * @param id The ID of the residence type
   * @returns The residence type if found
   */
  async findOne(id: string): Promise<ResidenceType> {
    try {
      const residenceType = await this.residenceTypeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!residenceType) {
        throw new HttpException(
          `Residence type with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return residenceType;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find residence type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a residence type by ID
   * @param id The ID of the residence type to update
   * @param updateResidenceTypeDto The data to update
   * @returns The updated residence type
   */
  async update(
    id: string,
    updateResidenceTypeDto: UpdateResidenceTypeDto,
  ): Promise<ResidenceType> {
    try {
      // Find the residence type first
      const residenceType = await this.residenceTypeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!residenceType) {
        throw new HttpException(
          `Residence type with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateResidenceTypeDto.name &&
        updateResidenceTypeDto.name !== residenceType.name
      ) {
        const existingResidenceType = await this.residenceTypeModel.findOne({
          name: updateResidenceTypeDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingResidenceType) {
          throw new HttpException(
            'A residence type with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Update the residence type
      Object.assign(residenceType, updateResidenceTypeDto);

      // Save the updated residence type
      return await residenceType.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update residence type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a residence type by ID
   * @param id The ID of the residence type to delete
   * @returns The deleted residence type
   */
  async remove(id: string): Promise<ResidenceType> {
    try {
      // Find the residence type first
      const residenceType = await this.residenceTypeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!residenceType) {
        throw new HttpException(
          `Residence type with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      residenceType.archive = true;

      // Save the updated residence type
      return await residenceType.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete residence type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
