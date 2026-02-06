import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Design, DesignDocument } from './designs.schema';
import { CreateDesignDto } from './dto/create-design.dto';
import { UpdateDesignDto } from './dto/update-design.dto';
import { ResidenceTypesService } from '../residence-types/residence-types.service';
import { RoomTypesService } from '../room-types/room-types.service';
import { ThemesService } from '../themes/themes.service';
import { BudgetCategoriesService } from '../budget-categories/budget-categories.service';

@Injectable()
export class DesignsService {
  constructor(
    @InjectModel(Design.name)
    private designModel: Model<DesignDocument>,
    private readonly residenceTypesService: ResidenceTypesService,
    private readonly roomTypesService: RoomTypesService,
    private readonly themesService: ThemesService,
    private readonly budgetCategoriesService: BudgetCategoriesService,
  ) {}

  /**
   * Create a new design
   * @param createDesignDto The design data
   * @returns The created design
   */
  async create(createDesignDto: CreateDesignDto): Promise<Design> {
    try {
      // Check if a design with the same name already exists and is not archived
      const existingDesign = await this.designModel.findOne({
        name: createDesignDto.name,
        archive: false,
      }).exec();

      if (existingDesign) {
        throw new HttpException(
          'A design with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate that combinations is not empty
      if (createDesignDto.combinations.length === 0) {
        throw new HttpException(
          'Design must have at least one combination',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate all combinations
      await this.validateCombinations(createDesignDto.combinations);

      // Validate budget category exists
      await this.validateBudgetCategory(createDesignDto.budgetCategory);

      // Create and save the new design
      const newDesign = new this.designModel(createDesignDto);
      const savedDesign = await newDesign.save();
      
      // Return the populated design to include full selection data
      return this.findOne(savedDesign.id);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create design: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all non-archived designs with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of designs and total count
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ designs: Design[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);
      // Ensure limit is between 1 and 100
      limit = Math.min(100, Math.max(1, limit));

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Base query: only return non-archived designs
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
      const designs = await this.designModel
        .find(query)
        .populate({
          path: 'combinations.residenceType',
          select: 'name',
          strictPopulate: false,
        })
        .populate({
          path: 'combinations.roomType',
          select: 'name',
          strictPopulate: false,
        })
        .populate({
          path: 'combinations.theme',
          select: 'name',
          strictPopulate: false,
        })
        .populate({
          path: 'budgetCategory',
          select: 'name',
          strictPopulate: false,
        })
        .sort(sort as any)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();

      // Get total count for pagination metadata
      const total = await this.designModel.countDocuments(query).exec();

      return { designs, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch designs: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a design by ID
   * @param id The ID of the design
   * @returns The design if found
   */
  async findOne(id: string): Promise<Design> {
    try {
      const design = await this.designModel
        .findOne({ _id: id, archive: false })
        .populate({
          path: 'combinations.residenceType',
          select: 'name',
          strictPopulate: false
        })
        .populate({
          path: 'combinations.roomType',
          select: 'name',
          strictPopulate: false
        })
        .populate({
          path: 'combinations.theme',
          select: 'name',
          strictPopulate: false
        })
        .populate({
          path: 'budgetCategory',
          select: 'name',
          strictPopulate: false
        })
        .lean()
        .exec();

      if (!design) {
        throw new HttpException(
          `Design with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      return design;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find design: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a design by ID
   * @param id The ID of the design to update
   * @param updateDesignDto The data to update
   * @returns The updated design
   */
  async update(
    id: string,
    updateDesignDto: UpdateDesignDto,
  ): Promise<Design> {
    try {
      // Find the design first
      const design = await this.designModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!design) {
        throw new HttpException(
          `Design with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if name is being updated and if it already exists
      if (
        updateDesignDto.name &&
        updateDesignDto.name !== design.name
      ) {
        const existingDesign = await this.designModel.findOne({
          name: updateDesignDto.name,
          _id: { $ne: id },
          archive: false,
        }).exec();

        if (existingDesign) {
          throw new HttpException(
            'A design with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate that combinations is not empty if provided
      if (updateDesignDto.combinations !== undefined) {
        if (updateDesignDto.combinations.length === 0) {
          throw new HttpException(
            'Design must have at least one combination',
            HttpStatus.BAD_REQUEST,
          );
        }
        
        // Validate all combinations if they are being updated
        await this.validateCombinations(updateDesignDto.combinations);
      }

      // Validate budget category if it's being updated
      if (updateDesignDto.budgetCategory !== undefined) {
        await this.validateBudgetCategory(updateDesignDto.budgetCategory);
      }

      // Update the design - only assign the fields that are provided
      if (updateDesignDto.name !== undefined) design.name = updateDesignDto.name;
      if (updateDesignDto.description !== undefined) design.description = updateDesignDto.description;
      if (updateDesignDto.coohomUrl !== undefined) design.coohomUrl = updateDesignDto.coohomUrl;
      if (updateDesignDto.thumbnail !== undefined) design.thumbnail = updateDesignDto.thumbnail;
      if (updateDesignDto.combinations !== undefined) design.combinations = updateDesignDto.combinations as any;
      if (updateDesignDto.budgetCategory !== undefined) design.budgetCategory = updateDesignDto.budgetCategory as any;
      if (updateDesignDto.price !== undefined) design.price = updateDesignDto.price;

      // Save the updated design
      try {
        await design.save();
        // Return the populated design to include full combination data
        return this.findOne(id);
      } catch (error) {
        throw new HttpException(
          `Failed to update design: ${error.message}`,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update design: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a design by ID
   * @param id The ID of the design to delete
   * @returns The deleted design
   */
  async remove(id: string): Promise<Design> {
    try {
      // Find the design first
      const design = await this.designModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!design) {
        throw new HttpException(
          `Design with id ${id} not found`,
          HttpStatus.NOT_FOUND,
        );
      }

      // Soft delete by setting archive to true
      design.archive = true;

      // Save the updated design
      return await design.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete design: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get a hierarchical structure of residence types, room types, and themes for selection
   * @returns The hierarchical structure of available selections
   */
  async getSelectionTree() {
    try {
      const residenceTypes = await this.residenceTypesService.findAllForSelection();
      
      const result: Array<{
        id: string;
        name: string;
        roomTypes: Array<{
          id: string;
          name: string;
          themes: Array<{
            id: string;
            name: string;
          }>;
        }>;
      }> = [];
      
      for (const residenceType of residenceTypes) {
        // Get all room types for this residence type
        const roomTypesForResidence = await this.getRoomTypesForResidenceType(residenceType.id);
        
        const roomTypesWithThemes: Array<{
          id: string;
          name: string;
          themes: Array<{
            id: string;
            name: string;
          }>;
        }> = [];
        
        for (const roomType of roomTypesForResidence) {
          // Get all themes for this room type
          const themesForRoomType = await this.getThemesForRoomType(roomType.id);
          
          roomTypesWithThemes.push({
            id: roomType.id,
            name: roomType.name,
            themes: themesForRoomType,
          });
        }
        
        result.push({
          id: residenceType.id,
          name: residenceType.name,
          roomTypes: roomTypesWithThemes,
        });
      }
      
      return result;
    } catch (error) {
      throw new HttpException(
        `Failed to get selection tree: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get room types for a specific residence type
   * @param residenceTypeId The ID of the residence type
   * @returns The room types associated with the residence type
   */
  private async getRoomTypesForResidenceType(residenceTypeId: string): Promise<Array<{ id: string; name: string }>> {
    try {
      // Query room types that have this residence type in their residenceTypes array
      const roomTypes = await this.roomTypesService['roomTypeModel']
        .find({ 
          archive: false,
          residenceTypes: residenceTypeId
        })
        .select('_id name')
        .lean()
        .exec();

      return roomTypes.map(type => ({
        id: type._id.toString(),
        name: type.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to get room types for residence type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get themes for a specific room type
   * @param roomTypeId The ID of the room type
   * @returns The themes associated with the room type
   */
  private async getThemesForRoomType(roomTypeId: string): Promise<Array<{ id: string; name: string }>> {
    try {
      // Query themes that have this room type in their roomTypes array
      const themes = await this.themesService['themeModel']
        .find({ 
          archive: false,
          roomTypes: roomTypeId
        })
        .select('_id name')
        .lean()
        .exec();

      return themes.map(theme => ({
        id: theme._id.toString(),
        name: theme.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to get themes for room type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate that all combinations have valid residence types, room types, and themes
   * Also validates that the combinations make sense (e.g., the room type belongs to the residence type)
   * @param combinations Array of design combinations to validate
   */
  private async validateCombinations(combinations: any[]): Promise<void> {
    for (const combination of combinations) {
      // Check if residence type exists and is not archived
      try {
        await this.residenceTypesService.findOne(combination.residenceType);
      } catch (error) {
        throw new HttpException(
          `Residence type with ID ${combination.residenceType} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if room type exists and is not archived
      let roomType;
      try {
        roomType = await this.roomTypesService.findOne(combination.roomType);
      } catch (error) {
        throw new HttpException(
          `Room type with ID ${combination.roomType} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if room type belongs to the selected residence type
      const roomTypeResidenceTypes = roomType.residenceTypes || [];
      const residenceTypeIds = roomTypeResidenceTypes.map(rt => 
        typeof rt === 'string' ? rt : ((rt as any)._id ? (rt as any)._id.toString() : undefined)
      ).filter(id => id !== undefined);

      if (!residenceTypeIds.includes(combination.residenceType)) {
        throw new HttpException(
          `Room type ${combination.roomType} does not belong to residence type ${combination.residenceType}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if theme exists and is not archived
      let theme;
      try {
        theme = await this.themesService.findOne(combination.theme);
      } catch (error) {
        throw new HttpException(
          `Theme with ID ${combination.theme} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if theme belongs to the selected room type
      const themeRoomTypes = theme.roomTypes || [];
      const roomTypeIds = themeRoomTypes.map(rt => 
        typeof rt === 'string' ? rt : ((rt as any)._id ? (rt as any)._id.toString() : undefined)
      ).filter(id => id !== undefined);

      if (!roomTypeIds.includes(combination.roomType)) {
        throw new HttpException(
          `Theme ${combination.theme} does not belong to room type ${combination.roomType}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }
  }

  /**
   * Validate that the budget category exists and is not archived
   * @param budgetCategoryId The budget category ID to validate
   */
  private async validateBudgetCategory(budgetCategoryId: string): Promise<void> {
    try {
      await this.budgetCategoriesService.findOne(budgetCategoryId);
    } catch (error) {
      throw new HttpException(
        `Budget category with ID ${budgetCategoryId} does not exist or is archived`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
