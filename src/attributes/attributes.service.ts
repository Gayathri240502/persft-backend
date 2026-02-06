import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Attribute, AttributeDocument, AttributeType } from './attributes.schema';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';

@Injectable()
export class AttributesService {
  constructor(
    @InjectModel(Attribute.name)
    private attributeModel: Model<AttributeDocument>,
  ) {}

  /**
   * Create a new attribute
   * @param createAttributeDto The attribute data
   * @returns The created attribute
   */
  async create(createAttributeDto: CreateAttributeDto): Promise<Attribute> {
    try {
      // Check if an attribute with the same name already exists and is not archived
      const existingAttribute = await this.attributeModel.findOne({
        name: createAttributeDto.name,
        archive: false,
      }).exec();

      if (existingAttribute) {
        throw new HttpException(
          'An attribute with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate attribute type is correct
      if (!Object.values(AttributeType).includes(createAttributeDto.type)) {
        throw new HttpException(
          'Invalid attribute type',
          HttpStatus.BAD_REQUEST,
        );
      }

      const newAttribute = new this.attributeModel(createAttributeDto);
      return await newAttribute.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create attribute: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived attributes with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of attributes and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ attributes: Attribute[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived attributes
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
      const attributes = await this.attributeModel
        .find(query)
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.attributeModel.countDocuments(query).exec();

      return { attributes, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch attributes: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all attribute types for dropdown selection
   * @returns Array of attribute types
   */
  getAttributeTypes(): { value: string; label: string }[] {
    return Object.values(AttributeType).map(type => ({
      value: type,
      label: this.formatAttributeTypeLabel(type),
    }));
  }

  /**
   * Find an attribute by ID
   * @param id The ID of the attribute
   * @returns The attribute if found
   */
  async findOne(id: string): Promise<Attribute> {
    try {
      const attribute = await this.attributeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!attribute) {
        throw new HttpException(
          `Attribute with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return attribute;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find attribute: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update an attribute by ID
   * @param id The ID of the attribute to update
   * @param updateAttributeDto The data to update
   * @returns The updated attribute
   */
  async update(
    id: string,
    updateAttributeDto: UpdateAttributeDto,
  ): Promise<Attribute> {
    try {
      // Find the attribute first
      const attribute = await this.attributeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!attribute) {
        throw new HttpException(
          `Attribute with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateAttributeDto.name &&
        updateAttributeDto.name !== attribute.name
      ) {
        const existingAttribute = await this.attributeModel.findOne({
          name: updateAttributeDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingAttribute) {
          throw new HttpException(
            'An attribute with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate attribute type is correct if it's being updated
      if (
        updateAttributeDto.type &&
        !Object.values(AttributeType).includes(updateAttributeDto.type)
      ) {
        throw new HttpException(
          'Invalid attribute type',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Update the attribute - only assign the fields that are provided
      if (updateAttributeDto.name !== undefined) attribute.name = updateAttributeDto.name;
      if (updateAttributeDto.description !== undefined) attribute.description = updateAttributeDto.description;
      if (updateAttributeDto.type !== undefined) attribute.type = updateAttributeDto.type;

      // Save the updated attribute
      try {
        return await attribute.save();
      } catch (error) {
        throw new HttpException(
          `Failed to update attribute: ${error.message}`,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update attribute: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete an attribute by ID
   * @param id The ID of the attribute to delete
   * @returns The deleted attribute
   */
  async remove(id: string): Promise<Attribute> {
    try {
      // Find the attribute first
      const attribute = await this.attributeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!attribute) {
        throw new HttpException(
          `Attribute with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      attribute.archive = true;

      // Save the updated attribute
      return await attribute.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete attribute: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Format attribute type label for display
   * @param type The attribute type to format
   * @returns The formatted attribute type label
   */
  private formatAttributeTypeLabel(type: string): string {
    // Convert from snake_case or UPPERCASE to Title Case with spaces
    return type
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, char => char.toUpperCase());
  }
}
