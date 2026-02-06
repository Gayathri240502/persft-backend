import { HttpException, HttpStatus, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DesignsService } from '../designs/designs.service';
import { ResidenceTypesService } from '../residence-types/residence-types.service';
import { RoomTypesService } from '../room-types/room-types.service';
import { ThemesService } from '../themes/themes.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project, ProjectDocument } from './projects.schema';

@Injectable()
export class ProjectsService implements OnModuleInit {
  private readonly logger = new Logger(ProjectsService.name);

  /**
   * This method runs when the module is initialized
   * It migrates existing projects to the new flat selection structure
   */
  async onModuleInit() {
    try {
      // Find all projects with selections that have _id fields
      const projectsToMigrate = await this.projectModel.find({
        'selections._id': { $exists: true }
      }).exec();

      this.logger.log(`Found ${projectsToMigrate.length} projects to migrate to flat selection structure`);

      // Update each project to remove the _id from selections
      for (const project of projectsToMigrate) {
        // Extract the important fields from each selection and remove the _id
        const cleanSelections = project.selections.map(selection => ({
          residenceType: selection.residenceType,
          roomType: selection.roomType,
          theme: selection.theme,
          design: selection.design
        }));

        // Update the project with the cleaned selections
        await this.projectModel.updateOne(
          { _id: project._id },
          { $set: { selections: cleanSelections } }
        );
      }

      if (projectsToMigrate.length > 0) {
        this.logger.log(`Successfully migrated ${projectsToMigrate.length} projects to the new flat selection structure`);
      }
    } catch (error) {
      this.logger.error(`Error migrating projects: ${error.message}`);
    }
  }
  constructor(
    @InjectModel(Project.name) private projectModel: Model<ProjectDocument>,
    private readonly residenceTypesService: ResidenceTypesService,
    private readonly roomTypesService: RoomTypesService,
    private readonly themesService: ThemesService,
    private readonly designsService: DesignsService,
  ) {}

  /**
   * Create a new project with validated selections
   * @param createProjectDto Project data with selections
   * @returns The created project
   */
  async create(createProjectDto: CreateProjectDto): Promise<Project> {
    try {
      // Validate project name uniqueness
      const existingProject = await this.projectModel
        .findOne({ name: createProjectDto.name, archive: false })
        .exec();

      if (existingProject) {
        throw new HttpException(
          'A project with this name already exists',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate all selections
      await this.validateSelections(createProjectDto.selections);

      // Create the project
      const newProject = new this.projectModel(createProjectDto);
      const savedProject = await newProject.save();
      
      // Return the fully populated project
      return this.findOne(savedProject.id);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create project: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all projects with pagination, sorting, and filtering
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name or description
   * @returns Projects with pagination metadata
   */
  async findAll(
    page = 1,
    limit = 10,
    sortField = 'createdAt',
    sortOrder = 'desc',
    search?: string,
  ): Promise<{ projects: Project[]; total: number; page: number; limit: number }> {
    try {
      const query: any = { archive: false };

      // Add search if provided
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;

      // Execute query with pagination and sorting
      // No populates for list view - keeps response fast
      const projects = await this.projectModel
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean() // Convert to plain JavaScript object
        .exec();

      // Get total count for pagination
      const total = await this.projectModel.countDocuments(query).exec();

      return {
        projects,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch projects: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a single project by ID
   * @param id Project ID
   * @returns The found project
   */
  async findOne(id: string): Promise<Project> {
    try {
      const project = await this.projectModel
        .findOne({ _id: id, archive: false })
        .populate({
          path: 'selections.residenceType',
          select: 'name description thumbnail',
          match: { archive: false },
          strictPopulate: false
        })
        .populate({
          path: 'selections.roomType',
          select: 'name description thumbnail',
          match: { archive: false },
          strictPopulate: false
        })
        .populate({
          path: 'selections.theme',
          select: 'name description thumbnail',
          match: { archive: false },
          strictPopulate: false
        })
        .populate({
          path: 'selections.design',
          select: 'name description thumbnail coohomUrl',
          match: { archive: false },
          strictPopulate: false
        })
        .lean() // Convert to plain JavaScript object
        .exec();

      if (!project) {
        throw new HttpException('Project not found', HttpStatus.NOT_FOUND);
      }

      return project;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch project: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a project
   * @param id Project ID
   * @param updateProjectDto Updated project data
   * @returns The updated project
   */
  async update(id: string, updateProjectDto: UpdateProjectDto): Promise<Project> {
    try {
      // Find the project to update
      const project = await this.projectModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!project) {
        throw new HttpException('Project not found', HttpStatus.NOT_FOUND);
      }

      // Check name uniqueness if name is being updated
      if (updateProjectDto.name && updateProjectDto.name !== project.name) {
        const existingProject = await this.projectModel
          .findOne({
            name: updateProjectDto.name,
            archive: false,
            _id: { $ne: id },
          })
          .exec();

        if (existingProject) {
          throw new HttpException(
            'A project with this name already exists',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate selections if provided
      if (updateProjectDto.selections) {
        await this.validateSelections(updateProjectDto.selections);
      }

      // Update fields
      if (updateProjectDto.name !== undefined) project.name = updateProjectDto.name;
      if (updateProjectDto.description !== undefined) project.description = updateProjectDto.description;
      if (updateProjectDto.thumbnail !== undefined) project.thumbnail = updateProjectDto.thumbnail;
      if (updateProjectDto.selections !== undefined) project.selections = updateProjectDto.selections as any;

      // Save and return updated project
      return await project.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update project: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a project by setting archive to true
   * @param id Project ID
   * @returns The deleted project
   */
  async remove(id: string): Promise<Project> {
    try {
      const project = await this.projectModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!project) {
        throw new HttpException('Project not found', HttpStatus.NOT_FOUND);
      }

      // Soft delete
      project.archive = true;
      return await project.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete project: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all available options for project selections in a hierarchical structure
   * @returns Hierarchical structure of selection options
   */
  async getSelectionOptions(): Promise<any> {
    try {
      // Get all active residence types
      const residenceTypesResult = await this.residenceTypesService.findAll(1, 1000);
      const residenceTypes = residenceTypesResult.residenceTypes.map(rt => ({
        id: (rt as any)._id.toString(),
        name: rt.name,
        roomTypes: [] as any[],
      }));

      // Get all active room types
      const roomTypesResult = await this.roomTypesService.findAll(1, 1000);
      
      // Process room types and associate with residence types
      for (const roomType of roomTypesResult.roomTypes) {
        const roomTypeId = (roomType as any)._id.toString();
        const roomTypeName = roomType.name;

        // For each residence type in this room type
        if (roomType.residenceTypes && Array.isArray(roomType.residenceTypes)) {
          for (const residenceType of roomType.residenceTypes) {
            const rtId = typeof residenceType === 'string' ? 
              residenceType : (residenceType as any)._id.toString();
            
            // Find the residence type in our structure and add a NEW room type object
            const rtIndex = residenceTypes.findIndex(rt => rt.id === rtId);
            if (rtIndex >= 0) {
              // Create a unique room type object for this residence type
              residenceTypes[rtIndex].roomTypes.push({
                id: roomTypeId,
                name: roomTypeName,
                themes: [] as any[], // Fresh array for this specific residence type
              });
            }
          }
        }
      }

      // Get all active themes
      const themesResult = await this.themesService.findAll(1, 1000);
      
      // Process themes and associate with room types
      for (const theme of themesResult.themes) {
        const themeId = (theme as any)._id.toString();
        const themeName = theme.name;

        // For each room type in this theme
        if (theme.roomTypes && Array.isArray(theme.roomTypes)) {
          for (const roomType of theme.roomTypes) {
            const rtId = typeof roomType === 'string' ? 
              roomType : (roomType as any)._id.toString();
            
            // Find all residence types that have this room type
            for (const rt of residenceTypes) {
              const roomTypeIndex = rt.roomTypes.findIndex(rmt => rmt.id === rtId);
              if (roomTypeIndex >= 0) {
                // Create a unique theme object for this specific room type
                rt.roomTypes[roomTypeIndex].themes.push({
                  id: themeId,
                  name: themeName,
                  designs: [] as any[], // Fresh array for this specific room type
                });
              }
            }
          }
        }
      }

      // Get all active designs
      const designsResult = await this.designsService.findAll(1, 1000);
      
      // Process designs and associate with themes based on their combinations
      for (const design of designsResult.designs) {
        const designObj = {
          id: (design as any)._id.toString(),
          name: design.name,
        };

        // For each combination in this design
        if (design.combinations && Array.isArray(design.combinations)) {
          for (const combination of design.combinations) {
            const rtId = typeof combination.residenceType === 'string' ? 
              combination.residenceType : (combination.residenceType as any)._id.toString();
            
            const rmtId = typeof combination.roomType === 'string' ? 
              combination.roomType : (combination.roomType as any)._id.toString();
            
            const themeId = typeof combination.theme === 'string' ? 
              combination.theme : (combination.theme as any)._id.toString();
            
            // Find the residence type
            const rtIndex = residenceTypes.findIndex(rt => rt.id === rtId);
            if (rtIndex >= 0) {
              // Find the room type within this residence type
              const rmtIndex = residenceTypes[rtIndex].roomTypes.findIndex(rmt => rmt.id === rmtId);
              if (rmtIndex >= 0) {
                // Find the theme within this room type
                const themeIndex = residenceTypes[rtIndex].roomTypes[rmtIndex].themes.findIndex(th => th.id === themeId);
                if (themeIndex >= 0) {
                  // Add the design to this specific theme (no duplication since each theme is unique per path)
                  residenceTypes[rtIndex].roomTypes[rmtIndex].themes[themeIndex].designs.push(designObj);
                }
              }
            }
          }
        }
      }

      return residenceTypes;
    } catch (error) {
      throw new HttpException(
        `Failed to fetch selection options: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate project selections to ensure they form valid combinations
   * @param selections Array of project selections
   */
  private async validateSelections(selections: any[]): Promise<void> {
    // Ensure there's at least one selection
    if (!selections || selections.length === 0) {
      throw new HttpException(
        'At least one selection is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate each selection
    for (const selection of selections) {
      // Check if residence type exists and is not archived
      try {
        await this.residenceTypesService.findOne(selection.residenceType);
      } catch (error) {
        throw new HttpException(
          `Residence type with ID ${selection.residenceType} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if room type exists and is not archived
      let roomType;
      try {
        roomType = await this.roomTypesService.findOne(selection.roomType);
      } catch (error) {
        throw new HttpException(
          `Room type with ID ${selection.roomType} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if room type belongs to the selected residence type
      const roomTypeResidenceTypes = roomType.residenceTypes || [];
      const residenceTypeIds = roomTypeResidenceTypes.map(rt => 
        typeof rt === 'string' ? rt : (rt._id ? rt._id.toString() : undefined)
      ).filter(id => id !== undefined);

      if (!residenceTypeIds.includes(selection.residenceType)) {
        throw new HttpException(
          `Room type ${selection.roomType} does not belong to residence type ${selection.residenceType}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if theme exists and is not archived
      let theme;
      try {
        theme = await this.themesService.findOne(selection.theme);
      } catch (error) {
        throw new HttpException(
          `Theme with ID ${selection.theme} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if theme belongs to the selected room type
      const themeRoomTypes = theme.roomTypes || [];
      const roomTypeIds = themeRoomTypes.map(rt => 
        typeof rt === 'string' ? rt : (rt && rt._id ? rt._id.toString() : undefined)
      ).filter(id => id !== undefined);

      if (!roomTypeIds.includes(selection.roomType)) {
        throw new HttpException(
          `Theme ${selection.theme} does not belong to room type ${selection.roomType}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if design exists and is not archived
      let design;
      try {
        design = await this.designsService.findOne(selection.design);
      } catch (error) {
        throw new HttpException(
          `Design with ID ${selection.design} does not exist or is archived`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if design has a valid combination that matches this selection
      const designCombinations = design.combinations || [];
      const hasValidCombination = designCombinations.some(dc => {
        if (!dc) return false;

        const dcResidenceType = typeof dc.residenceType === 'string' ? 
          dc.residenceType : (dc.residenceType && dc.residenceType._id ? dc.residenceType._id.toString() : null);
        
        const dcRoomType = typeof dc.roomType === 'string' ? 
          dc.roomType : (dc.roomType && dc.roomType._id ? dc.roomType._id.toString() : null);
        
        const dcTheme = typeof dc.theme === 'string' ? 
          dc.theme : (dc.theme && dc.theme._id ? dc.theme._id.toString() : null);
        
        // Skip this combination if any of the values are null
        if (!dcResidenceType || !dcRoomType || !dcTheme) return false;
        
        return dcResidenceType === selection.residenceType && 
               dcRoomType === selection.roomType && 
               dcTheme === selection.theme;
      });

      if (!hasValidCombination) {
        throw new HttpException(
          `Design ${selection.design} does not support the combination of residence type ${selection.residenceType}, ` +
          `room type ${selection.roomType}, and theme ${selection.theme}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }
  }
}
