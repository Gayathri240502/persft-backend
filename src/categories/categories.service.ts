import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Category, CategoryDocument } from './categories.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  /**
   * Create a new category
   * @param createCategoryDto The category data
   * @returns The created category
   */
  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    try {
      // Check if a category with the same name already exists and is not archived
      const existingCategory = await this.categoryModel.findOne({
        name: createCategoryDto.name,
        archive: false,
      }).exec();

      if (existingCategory) {
        throw new HttpException(
          'A category with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      const newCategory = new this.categoryModel(createCategoryDto);
      return await newCategory.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived categories with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of categories and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ categories: Category[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived categories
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
      const categories = await this.categoryModel
        .find(query)
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.categoryModel.countDocuments(query).exec();

      return { categories, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch categories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a category by ID
   * @param id The ID of the category
   * @returns The category if found
   */
  async findOne(id: string): Promise<Category> {
    try {
      const category = await this.categoryModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!category) {
        throw new HttpException(
          `Category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return category;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a category by ID
   * @param id The ID of the category to update
   * @param updateCategoryDto The data to update
   * @returns The updated category
   */
  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    try {
      // Find the category first
      const category = await this.categoryModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!category) {
        throw new HttpException(
          `Category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateCategoryDto.name &&
        updateCategoryDto.name !== category.name
      ) {
        const existingCategory = await this.categoryModel.findOne({
          name: updateCategoryDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingCategory) {
          throw new HttpException(
            'A category with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Update the category - only assign the fields that are provided
      if (updateCategoryDto.name !== undefined) category.name = updateCategoryDto.name;
      if (updateCategoryDto.description !== undefined) category.description = updateCategoryDto.description;
      if (updateCategoryDto.thumbnail !== undefined) category.thumbnail = updateCategoryDto.thumbnail;

      // Save the updated category
      return await category.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a category by ID
   * @param id The ID of the category to delete
   * @returns The deleted category
   */
  async remove(id: string): Promise<Category> {
    try {
      // Find the category first
      const category = await this.categoryModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!category) {
        throw new HttpException(
          `Category with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      category.archive = true;

      // Save the updated category
      return await category.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete category: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
