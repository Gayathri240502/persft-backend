import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CategoriesService } from '../categories/categories.service';
import { AttributeGroupsService } from '../attribute-groups/attribute-groups.service';
import { SubCategory, SubCategoryDocument } from './sub-categories.schema';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';

@Injectable()
export class SubCategoriesService {
  constructor(
    @InjectModel(SubCategory.name) private subCategoryModel: Model<SubCategoryDocument>,
    private readonly categoriesService: CategoriesService,
    private readonly attributeGroupsService: AttributeGroupsService,
  ) {}

  /**
   * Create a new sub-category
   * @param createSubCategoryDto The sub-category data
   * @returns The created sub-category
   */
  async create(createSubCategoryDto: CreateSubCategoryDto): Promise<SubCategory> {
    try {
      // Check if a sub-category with the same name already exists and is not archived
      const existingSubCategory = await this.subCategoryModel.findOne({
        name: createSubCategoryDto.name,
        archive: false,
      }).exec();

      if (existingSubCategory) {
        throw new HttpException(
          'A sub-category with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that the category exists
      try {
        await this.categoriesService.findOne(createSubCategoryDto.category);
      } catch (error) {
        throw new HttpException(
          `Invalid category: ${error.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that all attribute groups exist if provided
      if (createSubCategoryDto.attributeGroups?.length) {
        await this.validateAttributeGroups(createSubCategoryDto.attributeGroups);
      }

      const newSubCategory = new this.subCategoryModel(createSubCategoryDto);
      return await newSubCategory.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create sub-category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived sub-categories with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @param categoryId Optional category ID for filtering
   * @returns Paginated list of sub-categories and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    categoryId?: string,
  ): Promise<{ subCategories: SubCategory[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived sub-categories
      const baseQuery: any = { archive: false };

      // Add category filter if provided
      if (categoryId) {
        baseQuery.category = categoryId;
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
      const subCategories = await this.subCategoryModel
        .find(query)
        .populate({
          path: 'category',
          select: 'name',
          match: { archive: false },
        })
        .populate({
          path: 'attributeGroups',
          select: 'name',
          match: { archive: false },
        })
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.subCategoryModel.countDocuments(query).exec();

      return { subCategories, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch sub-categories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a sub-category by ID
   * @param id The ID of the sub-category
   * @returns The sub-category if found
   */
  async findOne(id: string): Promise<SubCategory> {
    try {
      const subCategory = await this.subCategoryModel
        .findOne({ _id: id, archive: false })
        .populate({
          path: 'category',
          select: 'name',
          match: { archive: false },
        })
        .populate({
          path: 'attributeGroups',
          select: 'name',
          match: { archive: false },
        })
        .exec();

      if (!subCategory) {
        throw new HttpException(
          `Sub-category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return subCategory;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find sub-category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a sub-category by ID
   * @param id The ID of the sub-category to update
   * @param updateSubCategoryDto The data to update
   * @returns The updated sub-category
   */
  async update(
    id: string,
    updateSubCategoryDto: UpdateSubCategoryDto,
  ): Promise<SubCategory> {
    try {
      // Find the sub-category first
      const subCategory = await this.subCategoryModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!subCategory) {
        throw new HttpException(
          `Sub-category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateSubCategoryDto.name &&
        updateSubCategoryDto.name !== subCategory.name
      ) {
        const existingSubCategory = await this.subCategoryModel.findOne({
          name: updateSubCategoryDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingSubCategory) {
          throw new HttpException(
            'A sub-category with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate that the category exists if provided
      if (updateSubCategoryDto.category) {
        try {
          await this.categoriesService.findOne(updateSubCategoryDto.category);
        } catch (error) {
          throw new HttpException(
            `Invalid category: ${error.message}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate that all attribute groups exist if provided
      if (updateSubCategoryDto.attributeGroups?.length) {
        await this.validateAttributeGroups(updateSubCategoryDto.attributeGroups);
      }

      // Update the sub-category - only assign the fields that are provided
      if (updateSubCategoryDto.name !== undefined) subCategory.name = updateSubCategoryDto.name;
      if (updateSubCategoryDto.description !== undefined) subCategory.description = updateSubCategoryDto.description;
      if (updateSubCategoryDto.thumbnail !== undefined) subCategory.thumbnail = updateSubCategoryDto.thumbnail;
      if (updateSubCategoryDto.category !== undefined) subCategory.category = updateSubCategoryDto.category;
      if (updateSubCategoryDto.attributeGroups !== undefined) subCategory.attributeGroups = updateSubCategoryDto.attributeGroups;
      if (updateSubCategoryDto.hsnCode !== undefined) subCategory.hsnCode = updateSubCategoryDto.hsnCode;

      // Save the updated sub-category
      return await subCategory.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update sub-category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a sub-category by ID
   * @param id The ID of the sub-category to delete
   * @returns The deleted sub-category
   */
  async remove(id: string): Promise<SubCategory> {
    try {
      // Find the sub-category first
      const subCategory = await this.subCategoryModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!subCategory) {
        throw new HttpException(
          `Sub-category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      subCategory.archive = true;

      // Save the updated sub-category
      return await subCategory.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete sub-category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get categories for dropdown selection in the frontend
   * @returns List of categories with id and name
   */
  async getCategoriesForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const result = await this.categoriesService.findAll(1, 1000);
      return result.categories.map(category => ({
        id: (category as any)._id.toString(), // Use type assertion for MongoDB _id field
        name: category.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch categories for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get attribute groups for dropdown selection in the frontend
   * @returns List of attribute groups with id and name
   */
  async getAttributeGroupsForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const result = await this.attributeGroupsService.findAll(1, 1000);
      return result.attributeGroups.map(group => ({
        id: (group as any)._id.toString(), // Use type assertion for MongoDB _id field
        name: group.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch attribute groups for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate attribute groups
   * @param attributeGroupIds Array of attribute group IDs
   */
  private async validateAttributeGroups(attributeGroupIds: string[]): Promise<void> {
    // Check for duplicate attribute group IDs
    const uniqueIds = new Set(attributeGroupIds);
    if (uniqueIds.size !== attributeGroupIds.length) {
      throw new HttpException(
        'Duplicate attribute groups are not allowed',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate that all attribute groups exist and are not archived
    for (const groupId of attributeGroupIds) {
      try {
        await this.attributeGroupsService.findOne(groupId);
      } catch (error) {
        throw new HttpException(
          `Attribute group with id ${groupId} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }
  }
}
