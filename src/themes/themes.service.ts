import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from './themes.schema';
import { CreateThemeDto } from './dto/create-theme.dto';
import { UpdateThemeDto } from './dto/update-theme.dto';
import { RoomTypesService } from '../room-types/room-types.service';

@Injectable()
export class ThemesService {
  constructor(
    @InjectModel(Theme.name)
    private themeModel: Model<ThemeDocument>,
    private readonly roomTypesService: RoomTypesService,
  ) {}

  /**
   * Create a new theme
   * @param createThemeDto The theme data
   * @returns The created theme
   */
  async create(createThemeDto: CreateThemeDto): Promise<Theme> {
    try {
      // Check if a theme with the same name already exists and is not archived
      const existingTheme = await this.themeModel.findOne({
        name: createThemeDto.name,
        archive: false,
      }).exec();

      if (existingTheme) {
        throw new HttpException(
          'A theme with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that roomTypes is not empty
      if (createThemeDto.roomTypes.length === 0) {
        throw new HttpException(
          'Theme must have at least one room type',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that all room types exist
      for (const roomTypeId of createThemeDto.roomTypes) {
        try {
          await this.roomTypesService.findOne(roomTypeId);
        } catch (error) {
          throw new HttpException(
            `Room type with id ${roomTypeId} not found`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      const newTheme = new this.themeModel(createThemeDto);
      return await newTheme.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create theme: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived themes with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of themes and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ themes: Theme[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived themes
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
      const themes = await this.themeModel
        .find(query)
        .populate('roomTypes', 'name') // Populate room types with name field only
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.themeModel.countDocuments(query).exec();

      return { themes, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch themes: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a theme by ID
   * @param id The ID of the theme
   * @returns The theme if found
   */
  async findOne(id: string): Promise<Theme> {
    try {
      const theme = await this.themeModel
        .findOne({ _id: id, archive: false })
        .populate('roomTypes', 'name') // Populate room types with name field only
        .exec();

      if (!theme) {
        throw new HttpException(
          `Theme with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return theme;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find theme: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a theme by ID
   * @param id The ID of the theme to update
   * @param updateThemeDto The data to update
   * @returns The updated theme
   */
  async update(
    id: string,
    updateThemeDto: UpdateThemeDto,
  ): Promise<Theme> {
    try {
      // Find the theme first
      const theme = await this.themeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!theme) {
        throw new HttpException(
          `Theme with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateThemeDto.name &&
        updateThemeDto.name !== theme.name
      ) {
        const existingTheme = await this.themeModel.findOne({
          name: updateThemeDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingTheme) {
          throw new HttpException(
            'A theme with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate that roomTypes is not empty if provided
      if (updateThemeDto.roomTypes !== undefined) {
        if (updateThemeDto.roomTypes.length === 0) {
          throw new HttpException(
            'Theme must have at least one room type',
            HttpStatus.BAD_REQUEST,
          );
        }
        
        // Validate that all room types exist
        for (const roomTypeId of updateThemeDto.roomTypes) {
          try {
            await this.roomTypesService.findOne(roomTypeId);
          } catch (error) {
            throw new HttpException(
              `Room type with id ${roomTypeId} not found`,
              HttpStatus.BAD_REQUEST,
            );
          }
        }
      }

      // Update the theme - only assign the fields that are provided
      // This ensures we don't overwrite required fields with undefined
      if (updateThemeDto.name !== undefined) theme.name = updateThemeDto.name;
      if (updateThemeDto.description !== undefined) theme.description = updateThemeDto.description;
      if (updateThemeDto.thumbnail !== undefined) theme.thumbnail = updateThemeDto.thumbnail;
      if (updateThemeDto.roomTypes !== undefined) theme.roomTypes = updateThemeDto.roomTypes as any;

      // Save the updated theme
      try {
        return await theme.save();
      } catch (error) {
        throw new HttpException(
          `Failed to update theme: ${error.message}`,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update theme: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a theme by ID
   * @param id The ID of the theme to delete
   * @returns The deleted theme
   */
  async remove(id: string): Promise<Theme> {
    try {
      // Find the theme first
      const theme = await this.themeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!theme) {
        throw new HttpException(
          `Theme with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      theme.archive = true;

      // Save the updated theme
      return await theme.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete theme: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
