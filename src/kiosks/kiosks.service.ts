import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Kiosk, KioskDocument } from './schemas/kiosk.schema';
import { CreateKioskDto } from './dto/create-kiosk.dto';
import { UpdateKioskDto } from './dto/update-kiosk.dto';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { Country } from '../locations/schemas/country.schema';
import { State } from '../locations/schemas/state.schema';
import { City } from '../locations/schemas/city.schema';
import { Project } from '../projects/projects.schema';

@Injectable()
export class KiosksService {
  constructor(
    @InjectModel(Kiosk.name) private readonly kioskModel: Model<KioskDocument>,
    @InjectModel(Country.name) private readonly countryModel: Model<Country>,
    @InjectModel(State.name) private readonly stateModel: Model<State>,
    @InjectModel(City.name) private readonly cityModel: Model<City>,
    @InjectModel(Project.name) private readonly projectModel: Model<Project>,
    private readonly userService: UsersService,
  ) {}

  /**
   * Create a new kiosk with associated user account
   * @param createKioskDto The kiosk data
   * @returns The created kiosk with user details
   */
  async create(createKioskDto: CreateKioskDto): Promise<any> {
    try {
      // Validate location data if provided
      if (createKioskDto.country) {
        // Try to find the country by numeric ID or ObjectId
        let country: any = null;
        const countryNumericId = Number(createKioskDto.country);

        // If it's a valid numeric ID, try to find by numeric ID first
        if (!isNaN(countryNumericId)) {
          // Try with direct numeric query to MongoDB collection
          country = await this.countryModel.collection.findOne({ _id: countryNumericId } as any);
          if (country) {
            // Convert to Mongoose document
            country = await this.countryModel.hydrate(country);
          }
        }

        // If not found and it's a valid ObjectId, try by ObjectId
        if (!country && Types.ObjectId.isValid(createKioskDto.country)) {
          country = await this.countryModel.findById(createKioskDto.country).exec();
        }

        if (!country) {
          throw new HttpException('Country not found', HttpStatus.BAD_REQUEST);
        }

        if (createKioskDto.state) {
          // Try to find the state by numeric ID or ObjectId
          let state: any = null;
          const stateNumericId = Number(createKioskDto.state);

          // If it's a valid numeric ID, try to find by numeric ID first
          if (!isNaN(stateNumericId)) {
            // Try with direct numeric query
            state = await this.stateModel.collection.findOne({ _id: stateNumericId } as any);
            if (state) {
              // Convert to Mongoose document
              state = await this.stateModel.hydrate(state);
            }
          }

          // If not found and it's a valid ObjectId, try by ObjectId
          if (!state && Types.ObjectId.isValid(createKioskDto.state)) {
            state = await this.stateModel.findOne({
              _id: createKioskDto.state,
            }).exec();
          }

          if (!state) {
            throw new HttpException('State not found', HttpStatus.BAD_REQUEST);
          }

          // Verify the state belongs to the country
          const countryId = country && country._id ? country._id.toString() : null;
          const stateCountryId = state && state.country ? state.country.toString() : null;
          const stateCountryIdNumeric = state && (state as any).country_id ? (state as any).country_id.toString() : null;
          
          if (stateCountryId !== countryId && stateCountryIdNumeric !== createKioskDto.country) {
            throw new HttpException(
              'State does not belong to the specified country',
              HttpStatus.BAD_REQUEST,
            );
          }

          if (createKioskDto.city) {
            // Try to find the city by numeric ID or ObjectId
            let city: any = null;
            const cityNumericId = Number(createKioskDto.city);

            // If it's a valid numeric ID, try to find by numeric ID first
            if (!isNaN(cityNumericId)) {
              // Try with direct numeric query
              city = await this.cityModel.collection.findOne({ _id: cityNumericId } as any);
              if (city) {
                // Convert to Mongoose document
                city = await this.cityModel.hydrate(city);
              }
            }

            // If not found and it's a valid ObjectId, try by ObjectId
            if (!city && Types.ObjectId.isValid(createKioskDto.city)) {
              city = await this.cityModel.findOne({
                _id: createKioskDto.city,
              }).exec();
            }

            if (!city) {
              throw new HttpException('City not found', HttpStatus.BAD_REQUEST);
            }

            // Verify the city belongs to the state
            const stateId = state && state._id ? state._id.toString() : null;
            const cityStateId = city && city.state ? city.state.toString() : null;
            const cityStateIdNumeric = city && (city as any).state_id ? (city as any).state_id.toString() : null;
            
            if (cityStateId !== stateId && cityStateIdNumeric !== createKioskDto.state) {
              throw new HttpException(
                'City does not belong to the specified state',
                HttpStatus.BAD_REQUEST,
              );
            }
          }
        } else if (createKioskDto.city) {
          throw new HttpException('State must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      } else {
        if (createKioskDto.state) {
          throw new HttpException('Country must be specified when state is provided', HttpStatus.BAD_REQUEST);
        }
        if (createKioskDto.city) {
          throw new HttpException('Country and state must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      }

      // Validate projects if provided
      if (createKioskDto.projects && createKioskDto.projects.length > 0) {
        const validProjectIds: string[] = [];
        
        for (const projectId of createKioskDto.projects) {
          if (!Types.ObjectId.isValid(projectId)) {
            throw new HttpException(`Invalid project ID: ${projectId}`, HttpStatus.BAD_REQUEST);
          }

          const project = await this.projectModel
            .findOne({ _id: projectId })
            .exec();

          if (!project) {
            throw new HttpException(`Project not found: ${projectId}`, HttpStatus.BAD_REQUEST);
          }
          
          // Only add non-archived projects to the valid list
          if (!project.archive) {
            validProjectIds.push(projectId);
          }
        }
        
        // If all provided projects are archived, throw error
        if (validProjectIds.length === 0) {
          throw new HttpException(
            'No valid projects to assign. All provided projects are archived.',
            HttpStatus.BAD_REQUEST
          );
        }
        
        // Assign only valid projects
        createKioskDto.projects = validProjectIds;
      }

      // Create user with kiosk role
      const createUserDto: CreateUserDto = {
        firstName: createKioskDto.firstName,
        lastName: createKioskDto.lastName,
        username: createKioskDto.username,
        email: createKioskDto.email,
        phone: createKioskDto.phone,
        password: createKioskDto.password,
        role: ['kiosk'], // Fixed role for kiosks
        enabled: true // Enable by default
      };

      // Create the user with kiosk role
      const user = await this.userService.createUser(createUserDto);

      // Create kiosk record
      const kiosk = new this.kioskModel({
        keycloakId: user.keycloakId,
        description: createKioskDto.description,
        country: createKioskDto.country,
        state: createKioskDto.state,
        city: createKioskDto.city,
        address: createKioskDto.address,
        projects: createKioskDto.projects || [],
      });

      const savedKiosk = await kiosk.save();

      // Return combined kiosk and user data
      return { kiosk: await this.getKioskWithUserDetails(savedKiosk) };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create kiosk: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all non-archived kiosks with pagination
   * @param page Page number (1-based)
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort direction
   * @param searchTerm Search term for filtering
   * @returns Paginated list of kiosks with user details
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ kiosks: any[]; total: number }> {
    try {
      // Step 1: Get all kiosk keycloakIds
      const kioskRecords = await this.kioskModel.find({}, { keycloakId: 1 }).lean().exec();
      if (!kioskRecords.length) {
        return { kiosks: [], total: 0 };
      }
      const kioskKeycloakIds = kioskRecords.map(k => k.keycloakId);

      // Step 2: Build user query for kiosk role and optional search
      const userQuery: any = {
        keycloakId: { $in: kioskKeycloakIds },
        role: { $in: ['kiosk'] },
        archive: false
      };
      
      if (searchTerm) {
        userQuery.$or = [
          { firstName: { $regex: searchTerm, $options: 'i' } },
          { lastName: { $regex: searchTerm, $options: 'i' } },
          { username: { $regex: searchTerm, $options: 'i' } },
          { email: { $regex: searchTerm, $options: 'i' } },
          { phone: { $regex: searchTerm, $options: 'i' } }
        ];
      }
      
      // Step 3: Pagination and sorting
      const skip = (page - 1) * limit;
      const sort: Record<string, 1 | -1> = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      // Step 4: Query users directly via userModel
      const users = await this.userService['userModel']
        .find(userQuery)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();
      const total = await this.userService['userModel'].countDocuments(userQuery).exec();
      
      // Step 5: Match kiosk users with kiosk details
      const kiosksWithDetails = await Promise.all(
        users.map(async (user) => {
          const kioskDetails = await this.kioskModel
            .findOne({ keycloakId: user.keycloakId })
            .populate('projects', 'name')
            .exec();
            
          // We have to handle country, state, and city manually due to numeric IDs
          
          if (!kioskDetails) return null;
          
          // Extract only needed user fields - cast to any to handle all properties
          const userObj = {
            _id: (user as any)._id,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            keycloakId: user.keycloakId,
            email: user.email,
            phone: user.phone,
            role: user.role,
            enabled: user.enabled,
            archive: user.archive,
            createdAt: (user as any).createdAt,
            updatedAt: (user as any).updatedAt
          };
          
          // Handle country, state, and city with numeric IDs
          let country: any = null;
          let state: any = null;
          let city: any = null;
          
          // Populate country if set
          if (kioskDetails.country) {
            const countryId = kioskDetails.country;
            // Try to find by numeric ID first
            const numericId = Number(countryId);
            if (!isNaN(numericId)) {
              country = await this.countryModel.collection.findOne({ _id: numericId } as any);
              if (country) {
                country = await this.countryModel.hydrate(country);
              }
            }
            // Try with ObjectId if numeric ID failed
            if (!country && Types.ObjectId.isValid(countryId.toString())) {
              country = await this.countryModel.findById(countryId).exec();
            }
          }
          
          // Populate state if set
          if (kioskDetails.state) {
            const stateId = kioskDetails.state;
            // Try to find by numeric ID first
            const numericId = Number(stateId);
            if (!isNaN(numericId)) {
              state = await this.stateModel.collection.findOne({ _id: numericId } as any);
              if (state) {
                state = await this.stateModel.hydrate(state);
              }
            }
            // Try with ObjectId if numeric ID failed
            if (!state && Types.ObjectId.isValid(stateId.toString())) {
              state = await this.stateModel.findById(stateId).exec();
            }
          }
          
          // Populate city if set
          if (kioskDetails.city) {
            const cityId = kioskDetails.city;
            // Try to find by numeric ID first
            const numericId = Number(cityId);
            if (!isNaN(numericId)) {
              city = await this.cityModel.collection.findOne({ _id: numericId } as any);
              if (city) {
                city = await this.cityModel.hydrate(city);
              }
            }
            // Try with ObjectId if numeric ID failed
            if (!city && Types.ObjectId.isValid(cityId.toString())) {
              city = await this.cityModel.findById(cityId).exec();
            }
          }
          
          // Extract project data
          const projects: string[] = [];
          const projectNames: string[] = [];
          
          if (kioskDetails.projects && kioskDetails.projects.length > 0) {
            for (const project of kioskDetails.projects) {
              if (typeof project === 'object' && project !== null) {
                // Cast to any to safely access _id and name properties
                const projectObj = project as any;
                if (projectObj._id) {
                  projects.push(projectObj._id.toString());
                  if (projectObj.name) {
                    projectNames.push(projectObj.name);
                  }
                }
              } else if (typeof project === 'string') {
                projects.push(project);
              }
            }
          }
          
          return {
            ...userObj,
            description: kioskDetails.description,
            address: kioskDetails.address,
            country: kioskDetails.country,
            countryName: country && country.name ? country.name : null,
            state: kioskDetails.state,
            stateName: state && state.name ? state.name : null,
            city: kioskDetails.city,
            cityName: city && city.name ? city.name : null,
            projects: projects,
            projectNames: projectNames,
          };
        }),
      );
      
      // Filter out any null values (in case some users don't have kiosk details)
      const validKiosks = kiosksWithDetails.filter(k => k !== null);
      
      return { 
        kiosks: validKiosks,
        total: validKiosks.length
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch kiosks: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a kiosk by keycloakId
   * @param keycloakId The Keycloak ID
   * @returns The kiosk with user details
   */
  async findOne(keycloakId: string): Promise<any> {
    try {
      // Find the user
      const user = await this.userService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Kiosk not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has kiosk role
      if (!user.role.includes('kiosk')) {
        throw new HttpException('User is not a kiosk', HttpStatus.BAD_REQUEST);
      }
      
      // Find the kiosk details - skip population since we'll handle it manually for numeric IDs
      const kiosk = await this.kioskModel
        .findOne({ keycloakId })
        .populate('projects', 'name')  // Projects use ObjectId and can be populated normally
        .exec();
      
      if (!kiosk) {
        throw new HttpException('Kiosk details not found', HttpStatus.NOT_FOUND);
      }
      
      // Get kiosk with user details
      const kioskWithDetails = await this.getKioskWithUserDetails(kiosk);
      
      return { kiosk: kioskWithDetails };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch kiosk: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a kiosk and their user account
   * @param keycloakId The Keycloak ID
   * @param updateKioskDto The update data
   * @returns The updated kiosk with user details
   */
  async update(keycloakId: string, updateKioskDto: UpdateKioskDto): Promise<any> {
    try {
      // Find the user
      const user = await this.userService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Kiosk not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has kiosk role
      if (!user.role.includes('kiosk')) {
        throw new HttpException('User is not a kiosk', HttpStatus.BAD_REQUEST);
      }
      
      // Find kiosk details
      const kiosk = await this.kioskModel.findOne({ keycloakId }).exec();
      
      if (!kiosk) {
        throw new HttpException('Kiosk details not found', HttpStatus.NOT_FOUND);
      }
      
      // Validate location data if provided
      if (updateKioskDto.country) {
        // Try to find the country by numeric ID or ObjectId
        let country: any = null;
        const countryNumericId = Number(updateKioskDto.country);

        // If it's a valid numeric ID, try to find by numeric ID first
        if (!isNaN(countryNumericId)) {
          // Try with direct numeric query to MongoDB collection
          country = await this.countryModel.collection.findOne({ _id: countryNumericId } as any);
          if (country) {
            // Convert to Mongoose document
            country = await this.countryModel.hydrate(country);
          }
        }

        // If not found and it's a valid ObjectId, try by ObjectId
        if (!country && Types.ObjectId.isValid(updateKioskDto.country)) {
          country = await this.countryModel.findById(updateKioskDto.country).exec();
        }

        if (!country) {
          throw new HttpException('Country not found', HttpStatus.BAD_REQUEST);
        }
        
        // If state is also being updated
        if (updateKioskDto.state) {
          // Try to find the state by numeric ID or ObjectId
          let state: any = null;
          const stateNumericId = Number(updateKioskDto.state);

          // If it's a valid numeric ID, try to find by numeric ID first
          if (!isNaN(stateNumericId)) {
            // Try with direct numeric query
            state = await this.stateModel.collection.findOne({ _id: stateNumericId } as any);
            if (state) {
              // Convert to Mongoose document
              state = await this.stateModel.hydrate(state);
            }
          }

          // If not found and it's a valid ObjectId, try by ObjectId
          if (!state && Types.ObjectId.isValid(updateKioskDto.state)) {
            state = await this.stateModel.findOne({
              _id: updateKioskDto.state,
            }).exec();
          }

          if (!state) {
            throw new HttpException('State not found', HttpStatus.BAD_REQUEST);
          }

          // Verify the state belongs to the country
          const countryId = country && country._id ? country._id.toString() : null;
          const stateCountryId = state && state.country ? state.country.toString() : null;
          const stateCountryIdNumeric = state && (state as any).country_id ? (state as any).country_id.toString() : null;
          
          if (stateCountryId !== countryId && stateCountryIdNumeric !== updateKioskDto.country) {
            throw new HttpException(
              'State does not belong to the specified country',
              HttpStatus.BAD_REQUEST,
            );
          }
          
          // If city is also being updated
          if (updateKioskDto.city) {
            // Try to find the city by numeric ID or ObjectId
            let city: any = null;
            const cityNumericId = Number(updateKioskDto.city);

            // If it's a valid numeric ID, try to find by numeric ID first
            if (!isNaN(cityNumericId)) {
              // Try with direct numeric query
              city = await this.cityModel.collection.findOne({ _id: cityNumericId } as any);
              if (city) {
                // Convert to Mongoose document
                city = await this.cityModel.hydrate(city);
              }
            }

            // If not found and it's a valid ObjectId, try by ObjectId
            if (!city && Types.ObjectId.isValid(updateKioskDto.city)) {
              city = await this.cityModel.findOne({
                _id: updateKioskDto.city,
              }).exec();
            }
            
            if (!city) {
              throw new HttpException('City not found', HttpStatus.BAD_REQUEST);
            }

            // Verify the city belongs to the state
            const stateId = state && state._id ? state._id.toString() : null;
            const cityStateId = city && city.state ? city.state.toString() : null;
            const cityStateIdNumeric = city && (city as any).state_id ? (city as any).state_id.toString() : null;
            
            if (cityStateId !== stateId && cityStateIdNumeric !== updateKioskDto.state) {
              throw new HttpException(
                'City does not belong to the specified state',
                HttpStatus.BAD_REQUEST,
              );
            }
          }
        } else if (updateKioskDto.city) {
          throw new HttpException('State must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      } else {
        if (updateKioskDto.state) {
          throw new HttpException('Country must be specified when state is provided', HttpStatus.BAD_REQUEST);
        }
        if (updateKioskDto.city) {
          throw new HttpException('Country and state must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      }
      
      // Validate projects if provided
      if (updateKioskDto.projects && updateKioskDto.projects.length > 0) {
        const validProjectIds: string[] = [];
        
        for (const projectId of updateKioskDto.projects) {
          if (!Types.ObjectId.isValid(projectId)) {
            throw new HttpException(`Invalid project ID: ${projectId}`, HttpStatus.BAD_REQUEST);
          }

          const project = await this.projectModel
            .findOne({ _id: projectId })
            .exec();

          if (!project) {
            throw new HttpException(`Project not found: ${projectId}`, HttpStatus.BAD_REQUEST);
          }
          
          // Only add non-archived projects to the valid list
          if (!project.archive) {
            validProjectIds.push(projectId);
          }
        }
        
        // If all provided projects are archived, throw error
        if (validProjectIds.length === 0) {
          throw new HttpException(
            'No valid projects to assign. All provided projects are archived.',
            HttpStatus.BAD_REQUEST
          );
        }
        
        // Assign only valid projects
        updateKioskDto.projects = validProjectIds;
      }
      
      // Create DTO for user update (exclude kiosk-specific fields)
      const userUpdateData = {
        firstName: updateKioskDto.firstName,
        lastName: updateKioskDto.lastName,
        username: updateKioskDto.username,
        email: updateKioskDto.email,
        phone: updateKioskDto.phone,
        password: updateKioskDto.password,
        enabled: updateKioskDto.enabled,
      };
      
      // Remove undefined fields
      Object.keys(userUpdateData).forEach(key => {
        if (userUpdateData[key] === undefined) {
          delete userUpdateData[key];
        }
      });
      
      // Update user if there are user fields to update
      if (Object.keys(userUpdateData).length > 0) {
        await this.userService.updateUser(keycloakId, userUpdateData);
      }
      
      // Update kiosk-specific fields
      if (updateKioskDto.description !== undefined) {
        kiosk.description = updateKioskDto.description;
      }
      
      if (updateKioskDto.address !== undefined) {
        kiosk.address = updateKioskDto.address;
      }
      
      if (updateKioskDto.country !== undefined) {
        kiosk.country = updateKioskDto.country;
      }
      
      if (updateKioskDto.state !== undefined) {
        kiosk.state = updateKioskDto.state;
      }
      
      if (updateKioskDto.city !== undefined) {
        kiosk.city = updateKioskDto.city;
      }
      
      if (updateKioskDto.projects !== undefined) {
        kiosk.projects = updateKioskDto.projects;
      }
      
      await kiosk.save();
      
      // Return updated kiosk with user details
      const updatedKiosk = await this.getKioskWithUserDetails(kiosk);
      return { kiosk: updatedKiosk };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update kiosk: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a kiosk by setting archive to true
   * @param keycloakId The Keycloak ID
   * @returns The deleted kiosk
   */
  async remove(keycloakId: string): Promise<any> {
    try {
      // First, find the user and kiosk details before soft-deleting
      const user = await this.userService.findOne(keycloakId);
      
      // If user was not found (unlikely since findOne throws NotFound), handle that case
      if (!user) {
        throw new HttpException(
          `User with keycloakId ${keycloakId} not found`, 
          HttpStatus.NOT_FOUND
        );
      }
      
      // Find the kiosk details without population (we'll handle it manually)
      const kiosk = await this.kioskModel
        .findOne({ keycloakId })
        .populate('projects', 'name')
        .exec();
      
      if (!kiosk) {
        // If no kiosk found, just soft delete the user and return
        const deletedUser = await this.userService.softDeleteUser(keycloakId);
        return { kiosk: deletedUser };
      }
      
      // Prepare return data by combining user and kiosk data with location details
      // We need to manually handle location data that might have numeric IDs
      let country: any = null;
      let state: any = null;
      let city: any = null;
      
      // Populate country, state, city with same logic as in getKioskWithUserDetails
      // Handle country if present
      if (kiosk.country) {
        const countryId = kiosk.country;
        const numericId = Number(countryId);
        if (!isNaN(numericId)) {
          country = await this.countryModel.collection.findOne({ _id: numericId } as any);
          if (country) {
            country = await this.countryModel.hydrate(country);
          }
        }
        if (!country && Types.ObjectId.isValid(countryId.toString())) {
          country = await this.countryModel.findById(countryId).exec();
        }
      }
      
      // Handle state if present
      if (kiosk.state) {
        const stateId = kiosk.state;
        const numericId = Number(stateId);
        if (!isNaN(numericId)) {
          state = await this.stateModel.collection.findOne({ _id: numericId } as any);
          if (state) {
            state = await this.stateModel.hydrate(state);
          }
        }
        if (!state && Types.ObjectId.isValid(stateId.toString())) {
          state = await this.stateModel.findById(stateId).exec();
        }
      }
      
      // Handle city if present
      if (kiosk.city) {
        const cityId = kiosk.city;
        const numericId = Number(cityId);
        if (!isNaN(numericId)) {
          city = await this.cityModel.collection.findOne({ _id: numericId } as any);
          if (city) {
            city = await this.cityModel.hydrate(city);
          }
        }
        if (!city && Types.ObjectId.isValid(cityId.toString())) {
          city = await this.cityModel.findById(cityId).exec();
        }
      }
      
      // Extract project data
      const projects: string[] = [];
      const projectNames: string[] = [];
      
      if (kiosk.projects && kiosk.projects.length > 0) {
        for (const project of kiosk.projects) {
          if (typeof project === 'object' && project !== null) {
            const projectObj = project as any;
            if (projectObj._id) {
              projects.push(projectObj._id.toString());
              if (projectObj.name) {
                projectNames.push(projectObj.name);
              }
            }
          } else if (typeof project === 'string') {
            projects.push(project);
          }
        }
      }
      
      // NOW perform the soft delete after we've collected all the data
      await this.userService.softDeleteUser(keycloakId);
      
      // Construct the response object manually, similar to getKioskWithUserDetails
      const userObj = {
        _id: (user as any)._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        keycloakId: user.keycloakId,
        email: user.email,
        phone: user.phone,
        role: user.role,
        enabled: user.enabled,
        archive: true, // Mark as archived since we've deleted it
        createdAt: (user as any).createdAt,
        updatedAt: (user as any).updatedAt
      };
      
      // Return combined kiosk and user data
      return {
        kiosk: {
          ...userObj,
          description: kiosk.description,
          address: kiosk.address,
          country: kiosk.country,
          countryName: country && country.name ? country.name : null,
          state: kiosk.state,
          stateName: state && state.name ? state.name : null,
          city: kiosk.city,
          cityName: city && city.name ? city.name : null,
          projects: projects,
          projectNames: projectNames,
        }
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete kiosk: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Helper method to get kiosk with user details
   * @param kiosk The kiosk record
   * @returns Combined kiosk and user data
   */
  private async getKioskWithUserDetails(kiosk: KioskDocument): Promise<any> {
    try {
      // Get user data
      const user = await this.userService.findOne(kiosk.keycloakId);
      
      if (!user) {
        throw new HttpException('User not found for kiosk', HttpStatus.NOT_FOUND);
      }
      
      // We need to manually populate location and project data since we're using numeric IDs
      // which Mongoose can't automatically populate
      let country: any = null;
      let state: any = null;
      let city: any = null;
      
      // Populate country if set
      if (kiosk.country) {
        const countryId = kiosk.country;
        // Try to find by numeric ID first
        const numericId = Number(countryId);
        if (!isNaN(numericId)) {
          country = await this.countryModel.collection.findOne({ _id: numericId } as any);
          if (country) {
            country = await this.countryModel.hydrate(country);
          }
        }
        // Try with ObjectId if numeric ID failed
        if (!country && Types.ObjectId.isValid(countryId.toString())) {
          country = await this.countryModel.findById(countryId).exec();
        }
      }
      
      // Populate state if set
      if (kiosk.state) {
        const stateId = kiosk.state;
        // Try to find by numeric ID first
        const numericId = Number(stateId);
        if (!isNaN(numericId)) {
          state = await this.stateModel.collection.findOne({ _id: numericId } as any);
          if (state) {
            state = await this.stateModel.hydrate(state);
          }
        }
        // Try with ObjectId if numeric ID failed
        if (!state && Types.ObjectId.isValid(stateId.toString())) {
          state = await this.stateModel.findById(stateId).exec();
        }
      }
      
      // Populate city if set
      if (kiosk.city) {
        const cityId = kiosk.city;
        // Try to find by numeric ID first
        const numericId = Number(cityId);
        if (!isNaN(numericId)) {
          city = await this.cityModel.collection.findOne({ _id: numericId } as any);
          if (city) {
            city = await this.cityModel.hydrate(city);
          }
        }
        // Try with ObjectId if numeric ID failed
        if (!city && Types.ObjectId.isValid(cityId.toString())) {
          city = await this.cityModel.findById(cityId).exec();
        }
      }
      
      // Projects can still use regular population as they're ObjectIds
      await kiosk.populate('projects', 'name');
      
      // Extract only needed user fields to avoid mongoose internal data - cast to any to handle all properties
      const userObj = {
        _id: (user as any)._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        keycloakId: user.keycloakId,
        email: user.email,
        phone: user.phone,
        role: user.role,
        enabled: user.enabled,
        archive: user.archive,
        createdAt: (user as any).createdAt,
        updatedAt: (user as any).updatedAt
      };
      
      // Location data is already retrieved above
      
      // Extract project data
      const projects: string[] = [];
      const projectNames: string[] = [];
      
      if (kiosk.projects && kiosk.projects.length > 0) {
        for (const project of kiosk.projects) {
          if (typeof project === 'object' && project !== null) {
            // Cast to any to safely access _id and name properties
            const projectObj = project as any;
            if (projectObj._id) {
              projects.push(projectObj._id.toString());
              if (projectObj.name) {
                projectNames.push(projectObj.name);
              }
            }
          } else if (typeof project === 'string') {
            projects.push(project);
            // Try to fetch project name
            try {
              const projectDoc = await this.projectModel.findById(project).exec();
              if (projectDoc) {
                projectNames.push(projectDoc.name);
              }
            } catch (error) {
              // Ignore errors fetching project name
            }
          }
        }
      }
      
      // Combine user and kiosk data
      return {
        ...userObj,
        description: kiosk.description,
        address: kiosk.address,
        country: kiosk.country,
        countryName: country && country.name ? country.name : null,
        state: kiosk.state,
        stateName: state && state.name ? state.name : null,
        city: kiosk.city,
        cityName: city && city.name ? city.name : null,
        projects: projects,
        projectNames: projectNames,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to get kiosk details: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get projects for dropdown selection
   * @returns List of projects with ID and name
   */
  async getProjectsForDropdown(): Promise<any> {
    try {
      const projects = await this.projectModel
        .find({ archive: false })
        .select('_id name')
        .sort({ name: 1 })
        .lean()
        .exec();

      // Format the result to include _id and name
      const formattedProjects = projects.map((project: any) => ({
        _id: project._id.toString(),
        name: project.name
      }));

      return { projects: formattedProjects };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch projects: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get countries for dropdown selection
   * @returns List of countries with ID and name
   */
  async getCountriesForDropdown(): Promise<any> {
    try {
      // Get all countries directly from the MongoDB collection to preserve numeric IDs
      const countriesCollection = this.countryModel.collection;
      const countries = await countriesCollection.find({}).sort({ name: 1 }).toArray();

      // Format the result to include numeric _id and name
      const formattedCountries = countries.map((country: any) => ({
        _id: country._id,
        name: country.name
      }));

      return { countries: formattedCountries };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch countries: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get states for dropdown selection based on country
   * @param countryId Country ID to filter states
   * @returns List of states with ID and name
   */
  async getStatesForDropdown(countryId: string): Promise<any> {
    try {
      // Try to convert to numeric ID
      const numericId = Number(countryId);
      let states: any[] = [];

      // Check if the countryId is a valid numeric ID
      if (!isNaN(numericId)) {
        // Get states directly from collection to bypass Mongoose casting
        const statesCollection = this.stateModel.collection;
        
        // Try to find states using country_id field (which is numeric)
        const statesResult = await statesCollection.find({ country_id: numericId }).sort({ name: 1 }).toArray();
        
        // Fallback: If no states found using country_id, try with DBRef
        if (statesResult.length === 0) {
          const statesResult2 = await statesCollection.find({ 'country.$id': numericId }).sort({ name: 1 }).toArray();
          states = statesResult2;
        } else {
          states = statesResult;
        }
      } 
      // If it's not a numeric ID, try as MongoDB ObjectId (for backward compatibility)
      else if (Types.ObjectId.isValid(countryId)) {
        states = await this.stateModel
          .find({ country: countryId })
          .select('_id name')
          .sort({ name: 1 })
          .lean()
          .exec();
      } else {
        // Not a valid ID format
        throw new HttpException('Invalid country ID format', HttpStatus.BAD_REQUEST);
      }

      // Format the result to include _id and name
      const formattedStates = states.map((state: any) => ({
        _id: state._id,
        name: state.name
      }));

      return { states: formattedStates };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch states: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get cities for dropdown selection based on state
   * @param stateId State ID to filter cities
   * @returns List of cities with ID and name
   */
  async getCitiesForDropdown(stateId: string): Promise<any> {
    try {
      // Try to convert to numeric ID
      const numericId = Number(stateId);
      let cities: any[] = [];

      // Check if the stateId is a valid numeric ID
      if (!isNaN(numericId)) {
        // Get cities directly from collection to bypass Mongoose casting
        const citiesCollection = this.cityModel.collection;
        
        // Try to find cities using state_id field (which is numeric)
        const citiesResult = await citiesCollection.find({ state_id: numericId }).sort({ name: 1 }).toArray();
        
        // Fallback: If no cities found using state_id, try with DBRef
        if (citiesResult.length === 0) {
          const citiesResult2 = await citiesCollection.find({ 'state.$id': numericId }).sort({ name: 1 }).toArray();
          cities = citiesResult2;
        } else {
          cities = citiesResult;
        }
      } 
      // If it's not a numeric ID, try as MongoDB ObjectId (for backward compatibility)
      else if (Types.ObjectId.isValid(stateId)) {
        cities = await this.cityModel
          .find({ state: stateId })
          .select('_id name')
          .sort({ name: 1 })
          .lean()
          .exec();
      } else {
        // Not a valid ID format
        throw new HttpException('Invalid state ID format', HttpStatus.BAD_REQUEST);
      }

      // Format the result to include _id and name
      const formattedCities = cities.map((city: any) => ({
        _id: city._id,
        name: city.name
      }));

      return { cities: formattedCities };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch cities: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
