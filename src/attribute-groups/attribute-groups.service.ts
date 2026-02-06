import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AttributesService } from '../attributes/attributes.service';
import { AttributeGroup, AttributeGroupDocument, AttributeItem } from './attribute-groups.schema';
import { CreateAttributeGroupDto } from './dto/create-attribute-group.dto';
import { UpdateAttributeGroupDto } from './dto/update-attribute-group.dto';
import { AttributeItemDto } from './dto/attribute-item.dto';

// Interface for populating attribute details
export interface PopulatedAttributeItem extends AttributeItem {
  attributeDetails?: {
    _id: string;
    name: string;
  };
}

// Interface for attribute group with populated attributes
export interface PopulatedAttributeGroup {
  _id: string;
  name: string;
  description: string;
  attributes: PopulatedAttributeItem[];
  archive: boolean;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

@Injectable()
export class AttributeGroupsService {
  constructor(
    @InjectModel(AttributeGroup.name)
    private attributeGroupModel: Model<AttributeGroupDocument>,
    private readonly attributesService: AttributesService,
  ) {}

  /**
   * Create a new attribute group
   * @param createAttributeGroupDto The attribute group data
   * @returns The created attribute group
   */
  async create(
    createAttributeGroupDto: CreateAttributeGroupDto,
  ): Promise<AttributeGroup> {
    try {
      // Check if an attribute group with the same name already exists and is not archived
      const existingGroup = await this.attributeGroupModel
        .findOne({
          name: createAttributeGroupDto.name,
          archive: false,
        })
        .exec();

      if (existingGroup) {
        throw new HttpException(
          'An attribute group with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate all attribute IDs exist and are valid
      await this.validateAttributes(createAttributeGroupDto.attributes);

      // Convert the DTO format to the database format
      const attributeItems: AttributeItem[] = createAttributeGroupDto.attributes.map(item => ({
        attributeId: item.attribute,  // Store the attribute ID directly
        order: item.order,
      }));

      // Sort attributes by order to ensure they're stored in order
      const sortedAttributes = [...attributeItems].sort(
        (a, b) => a.order - b.order,
      );

      // Create a new attribute group with the converted attributes
      const attributeGroup = new this.attributeGroupModel({
        name: createAttributeGroupDto.name,
        description: createAttributeGroupDto.description,
        attributes: sortedAttributes,
      });

      return await attributeGroup.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create attribute group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all attribute groups with pagination and optional search
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term to filter by name or description
   * @returns Paginated list of attribute groups with populated attribute details
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ attributeGroups: PopulatedAttributeGroup[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);

      // Calculate skip based on page and limit
      const skip = (page - 1) * limit;

      // Build base query for non-archived records
      const baseQuery = { archive: false };

      // Add search term if provided (search in name or description)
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
      const attributeGroups = await this.attributeGroupModel
        .find(query)
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Manually populate attributes with full details
      const populatedGroups = await this.populateAttributeDetails(attributeGroups);

      // Get total count for pagination metadata
      const total = await this.attributeGroupModel.countDocuments(query).exec();

      return { attributeGroups: populatedGroups, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch attribute groups: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find an attribute group by ID
   * @param id The ID of the attribute group
   * @returns The attribute group with populated attribute details if found
   */
  async findOne(id: string): Promise<PopulatedAttributeGroup> {
    try {
      const attributeGroup = await this.attributeGroupModel
        .findOne({ _id: id, archive: false })
        .lean()
        .exec();

      if (!attributeGroup) {
        throw new HttpException(
          `Attribute group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Populate attributes with full details
      const [populatedGroup] = await this.populateAttributeDetails([attributeGroup]);
      return populatedGroup;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find attribute group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update an attribute group
   * @param id The ID of the attribute group to update
   * @param updateAttributeGroupDto The updated attribute group data
   * @returns The updated attribute group
   */
  async update(
    id: string,
    updateAttributeGroupDto: UpdateAttributeGroupDto,
  ): Promise<AttributeGroup> {
    try {
      // Check if the attribute group exists
      const existingGroup = await this.attributeGroupModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!existingGroup) {
        throw new HttpException(
          `Attribute group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if changing the name and if so, ensure it's unique
      if (
        updateAttributeGroupDto.name &&
        updateAttributeGroupDto.name !== existingGroup.name
      ) {
        const nameExists = await this.attributeGroupModel
          .findOne({
            name: updateAttributeGroupDto.name,
            _id: { $ne: id }, // Not this group
            archive: false,
          })
          .exec();

        if (nameExists) {
          throw new HttpException(
            'An attribute group with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Prepare update data object
      const updateData: any = {
        name: updateAttributeGroupDto.name,
        description: updateAttributeGroupDto.description,
      };

      // If attributes are being updated, validate and convert them
      if (updateAttributeGroupDto.attributes) {
        await this.validateAttributes(updateAttributeGroupDto.attributes);

        // Convert and sort attributes
        const attributeItems: AttributeItem[] = updateAttributeGroupDto.attributes.map(item => ({
          attributeId: item.attribute,  // Store the attribute ID directly
          order: item.order,
        }));
        
        // Sort attributes by order
        const sortedAttributes = [...attributeItems].sort((a, b) => a.order - b.order);
        updateData.attributes = sortedAttributes;
      }

      // Update the attribute group with the validated data
      const updatedGroup = await this.attributeGroupModel
        .findByIdAndUpdate(id, updateData, {
          new: true, // Return the updated document
          runValidators: true, // Run schema validators
        })
        .exec();

      if (!updatedGroup) {
        throw new HttpException(
          `Attribute group with id ${id} not found after update`,
          HttpStatus.NOT_FOUND,
        );
      }

      return updatedGroup;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update attribute group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Remove (archive) an attribute group
   * @param id The ID of the attribute group to remove
   * @returns Success message
   */
  async remove(id: string): Promise<{ message: string }> {
    try {
      // Check if the attribute group exists
      const existingGroup = await this.attributeGroupModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!existingGroup) {
        throw new HttpException(
          `Attribute group with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by marking as archived
      await this.attributeGroupModel
        .findByIdAndUpdate(id, { archive: true }, { new: true })
        .exec();

      return { message: `Attribute group ${id} archived successfully` };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to remove attribute group: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get attributes formatted for dropdown selection
   * @returns Formatted list of attributes
   */
  async getAttributesForSelection(): Promise<{ value: string; label: string }[]> {
    try {
      // Get all non-archived attributes
      const result = await this.attributesService.findAll();

      // Format for dropdown selection
      return result.attributes.map((attr: any) => ({
        value: attr._id.toString(), // ID as value
        label: attr.name, // Name as label
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to get attributes for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate that all attributes in the list exist
   * @param attributes List of attribute items to validate
   * @private
   */
  private async validateAttributes(
    attributes: AttributeItemDto[],
  ): Promise<void> {
    if (!attributes || attributes.length === 0) {
      throw new HttpException(
        'At least one attribute is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Collect all attribute IDs to validate
    const attributeIds = attributes.map((item) => item.attribute);

    // Check for duplicates in the provided attributes
    const uniqueIds = new Set(attributeIds);
    if (uniqueIds.size !== attributeIds.length) {
      throw new HttpException(
        'Duplicate attributes are not allowed',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate all attribute IDs exist in the database
    for (const attrId of attributeIds) {
      try {
        await this.attributesService.findOne(attrId);
      } catch (error) {
        throw new HttpException(
          `Attribute with id ${attrId} does not exist`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }
  }
  
  /**
   * Helper method to populate attribute details for attribute groups
   * @param attributeGroups List of attribute groups to populate
   * @private
   */
  private async populateAttributeDetails(attributeGroups: any[]): Promise<PopulatedAttributeGroup[]> {
    const populatedGroups = [...attributeGroups];
    
    // For each group
    for (const group of populatedGroups) {
      if (group.attributes && group.attributes.length > 0) {
        // For each attribute in the group
        for (const attrItem of group.attributes) {
          if (attrItem.attributeId) {
            try {
              // Fetch the attribute details
              const attr = await this.attributesService.findOne(attrItem.attributeId);
              // Add attribute details to the item while keeping the original attributeId
              attrItem.attributeDetails = {
                _id: (attr as any)._id.toString(),
                name: attr.name,
              };
            } catch (error) {
              // If attribute not found, provide default values
              attrItem.attributeDetails = {
                _id: attrItem.attributeId,
                name: 'Unknown Attribute',
              };
            }
          }
        }
      }
    }
    
    return populatedGroups as PopulatedAttributeGroup[];
  }
}
