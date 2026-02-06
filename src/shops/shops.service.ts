import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Shop } from './schemas/shop.schema';
import { CreateShopDto } from './dto/create-shop.dto';
import { UpdateShopDto } from './dto/update-shop.dto';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { Category } from '../categories/categories.schema';
import { SubCategory } from '../sub-categories/sub-categories.schema';
import { Country } from '../locations/schemas/country.schema';
import { State } from '../locations/schemas/state.schema';
import { City } from '../locations/schemas/city.schema';

@Injectable()
export class ShopsService {
  constructor(
    @InjectModel(Shop.name) private readonly shopModel: Model<Shop>,
    @InjectModel(Category.name) private readonly categoryModel: Model<Category>,
    @InjectModel(SubCategory.name) private readonly subCategoryModel: Model<SubCategory>,
    @InjectModel(Country.name) private readonly countryModel: Model<Country>,
    @InjectModel(State.name) private readonly stateModel: Model<State>,
    @InjectModel(City.name) private readonly cityModel: Model<City>,
    private readonly userService: UsersService,
  ) {}

  /**
   * Create a new shop with associated user account
   * @param createShopDto The shop data
   * @returns The created shop with user details
   */
  async create(createShopDto: CreateShopDto): Promise<any> {
    try {
      // Validate location data if provided
      if (createShopDto.country) {
        // Try to find the country by numeric ID or ObjectId
        let country: any = null;
        const countryNumericId = Number(createShopDto.country);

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
        if (!country && Types.ObjectId.isValid(createShopDto.country)) {
          country = await this.countryModel.findById(createShopDto.country).exec();
        }

        if (!country) {
          throw new HttpException('Country not found', HttpStatus.BAD_REQUEST);
        }

        if (createShopDto.state) {
          // Try to find the state by numeric ID or ObjectId
          let state: any = null;
          const stateNumericId = Number(createShopDto.state);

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
          if (!state && Types.ObjectId.isValid(createShopDto.state)) {
            state = await this.stateModel.findOne({
              _id: createShopDto.state,
            }).exec();
          }

          if (!state) {
            throw new HttpException('State not found', HttpStatus.BAD_REQUEST);
          }

          // Verify the state belongs to the country
          const countryId = country && country._id ? country._id.toString() : null;
          const stateCountryId = state && state.country ? state.country.toString() : null;
          const stateCountryIdNumeric = state && (state as any).country_id ? (state as any).country_id.toString() : null;
          
          if (stateCountryId !== countryId && stateCountryIdNumeric !== createShopDto.country) {
            throw new HttpException(
              'State does not belong to the specified country',
              HttpStatus.BAD_REQUEST,
            );
          }

          if (createShopDto.city) {
            // Try to find the city by numeric ID or ObjectId
            let city: any = null;
            const cityNumericId = Number(createShopDto.city);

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
            if (!city && Types.ObjectId.isValid(createShopDto.city)) {
              city = await this.cityModel.findOne({
                _id: createShopDto.city,
              }).exec();
            }

            if (!city) {
              throw new HttpException('City not found', HttpStatus.BAD_REQUEST);
            }

            // Verify the city belongs to the state
            const stateId = state && state._id ? state._id.toString() : null;
            const cityStateId = city && city.state ? city.state.toString() : null;
            const cityStateIdNumeric = city && (city as any).state_id ? (city as any).state_id.toString() : null;
            
            if (cityStateId !== stateId && cityStateIdNumeric !== createShopDto.state) {
              throw new HttpException(
                'City does not belong to the specified state',
                HttpStatus.BAD_REQUEST,
              );
            }
          }
        } else if (createShopDto.city) {
          throw new HttpException('State must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      } else {
        if (createShopDto.state) {
          throw new HttpException('Country must be specified when state is provided', HttpStatus.BAD_REQUEST);
        }
        if (createShopDto.city) {
          throw new HttpException('Country and state must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      }

      // Validate category and subcategory if provided
      if (createShopDto.category) {
        if (!Types.ObjectId.isValid(createShopDto.category)) {
          throw new HttpException('Invalid category ID', HttpStatus.BAD_REQUEST);
        }

        const category = await this.categoryModel
          .findOne({ _id: createShopDto.category, archive: false })
          .exec();

        if (!category) {
          throw new HttpException('Category not found', HttpStatus.BAD_REQUEST);
        }

        // If subcategory is provided, validate it belongs to the selected category
        if (createShopDto.subCategory) {
          if (!Types.ObjectId.isValid(createShopDto.subCategory)) {
            throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
          }

          const subCategory = await this.subCategoryModel
            .findOne({
              _id: createShopDto.subCategory,
              category: createShopDto.category,
              archive: false,
            })
            .exec();

          if (!subCategory) {
            throw new HttpException(
              'Subcategory not found or does not belong to the specified category',
              HttpStatus.BAD_REQUEST,
            );
          }
        }
      } else if (createShopDto.subCategory) {
        // Cannot have subcategory without category
        throw new HttpException(
          'Cannot specify subcategory without a category',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Create user with shop role
      const createUserDto: CreateUserDto = {
        firstName: createShopDto.firstName,
        lastName: createShopDto.lastName,
        username: createShopDto.username,
        email: createShopDto.email,
        phone: createShopDto.phone,
        password: createShopDto.password,
        role: ['shop'], // Fixed role for shops
        enabled: true // Enable by default
      };

      // Create the user with shop role
      const user = await this.userService.createUser(createUserDto);

      // Create shop record
      const shop = new this.shopModel({
        keycloakId: user.keycloakId,
        ownerName: createShopDto.ownerName,
        country: createShopDto.country,
        state: createShopDto.state,
        city: createShopDto.city,
        address: createShopDto.address,
        category: createShopDto.category,
        subCategory: createShopDto.subCategory,
      });

      const savedShop = await shop.save();

      // Return combined shop and user data
      return {shop: await this.getShopWithUserDetails(savedShop)};
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create shop: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all non-archived shops with pagination
   * @param page Page number (1-based)
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort direction
   * @param searchTerm Search term for filtering
   * @returns Paginated list of shops with user details
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ shops: any[]; total: number }> {
    try {
      // Step 1: Get all shop keycloakIds
      const shopRecords = await this.shopModel.find({}, { keycloakId: 1 }).lean().exec();
      if (!shopRecords.length) {
        return { shops: [], total: 0 };
      }
      const shopKeycloakIds = shopRecords.map(shop => shop.keycloakId);

      // Step 2: Build user query for shop role and optional search
      const userQuery: any = {
        keycloakId: { $in: shopKeycloakIds },
        role: { $in: ['shop'] },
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

      // Step 5: Get shop details for each user
      const shopsWithDetails = await Promise.all(
        users.map(async (user) => {
          const shopDetails = await this.shopModel
            .findOne({ keycloakId: user.keycloakId })
            .populate('category', 'name')
            .populate('subCategory', 'name')
            .exec();
          if (!shopDetails) return null;

          // Convert user document to a plain object to add properties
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

          // --- Location population logic (numeric or ObjectId) ---
          let country: any = null;
          let state: any = null;
          let city: any = null;

          if (shopDetails.country) {
            const countryId = shopDetails.country;
            const numericId = Number(countryId);
            if (!isNaN(numericId)) {
              country = await this.countryModel.collection.findOne({ _id: numericId } as any);
              if (country) country = await this.countryModel.hydrate(country);
            }
            if (!country && Types.ObjectId.isValid(countryId.toString())) {
              country = await this.countryModel.findById(countryId).exec();
            }
          }
          if (shopDetails.state) {
            const stateId = shopDetails.state;
            const numericId = Number(stateId);
            if (!isNaN(numericId)) {
              state = await this.stateModel.collection.findOne({ _id: numericId } as any);
              if (state) state = await this.stateModel.hydrate(state);
            }
            if (!state && Types.ObjectId.isValid(stateId.toString())) {
              state = await this.stateModel.findById(stateId).exec();
            }
          }
          if (shopDetails.city) {
            const cityId = shopDetails.city;
            const numericId = Number(cityId);
            if (!isNaN(numericId)) {
              city = await this.cityModel.collection.findOne({ _id: numericId } as any);
              if (city) city = await this.cityModel.hydrate(city);
            }
            if (!city && Types.ObjectId.isValid(cityId.toString())) {
              city = await this.cityModel.findById(cityId).exec();
            }
          }

          // --- Category and subcategory population ---
          const category = shopDetails.category && typeof shopDetails.category === 'object'
            ? shopDetails.category : null;
          const subCategory = shopDetails.subCategory && typeof shopDetails.subCategory === 'object'
            ? shopDetails.subCategory : null;

          return {
            ...userObj,
            ownerName: shopDetails.ownerName,
            address: shopDetails.address,
            country: shopDetails.country,
            countryName: country && country.name ? country.name : null,
            state: shopDetails.state,
            stateName: state && state.name ? state.name : null,
            city: shopDetails.city,
            cityName: city && city.name ? city.name : null,
            category: category ? (category as any)._id || shopDetails.category : null,
            categoryName: category ? (category as any).name : null,
            subCategory: subCategory ? (subCategory as any)._id || shopDetails.subCategory : null,
            subCategoryName: subCategory ? (subCategory as any).name : null,
          };
        })
      );
      const validShops = shopsWithDetails.filter(s => s !== null);
      return { shops: validShops, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch shops: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a shop by keycloakId
   * @param keycloakId The Keycloak ID
   * @returns The shop with user details
   */
  async findOne(keycloakId: string): Promise<any> {
    try {
      // Find the user
      const user = await this.userService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Shop not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has shop role
      if (!user.role.includes('shop')) {
        throw new HttpException('User is not a shop', HttpStatus.BAD_REQUEST);
      }
      
      // Find the shop details
      const shop = await this.shopModel
        .findOne({ keycloakId })
        //.populate('country', 'name')
        //.populate('state', 'name')
        //.populate('city', 'name')
        .populate('category', 'name')
        .populate('subCategory', 'name')
        .exec();
      
      if (!shop) {
        throw new HttpException('Shop details not found', HttpStatus.NOT_FOUND);
      }
      
      // Create a safe plain object from user document
      const shopWithDetails = await this.getShopWithUserDetails(shop);
      return { shop: shopWithDetails };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch shop: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a shop and their user account
   * @param keycloakId The Keycloak ID
   * @param updateShopDto The update data
   * @returns The updated shop with user details
   */
  async update(keycloakId: string, updateShopDto: UpdateShopDto): Promise<any> {
    try {
      // Find the user
      const user = await this.userService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Shop not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has shop role
      if (!user.role.includes('shop')) {
        throw new HttpException('User is not a shop', HttpStatus.BAD_REQUEST);
      }
      
      // Find shop details
      const shop = await this.shopModel.findOne({ keycloakId }).exec();
      
      if (!shop) {
        throw new HttpException('Shop details not found', HttpStatus.NOT_FOUND);
      }
      
      // Validate location data if provided
      if (updateShopDto.country) {
        // Try to find the country by numeric ID or ObjectId
        let country: any = null;
        const countryNumericId = Number(updateShopDto.country);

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
        if (!country && Types.ObjectId.isValid(updateShopDto.country)) {
          country = await this.countryModel.findById(updateShopDto.country).exec();
        }

        if (!country) {
          throw new HttpException('Country not found', HttpStatus.BAD_REQUEST);
        }
        
        // If state is also being updated
        if (updateShopDto.state) {
          // Try to find the state by numeric ID or ObjectId
          let state: any = null;
          const stateNumericId = Number(updateShopDto.state);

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
          if (!state && Types.ObjectId.isValid(updateShopDto.state)) {
            state = await this.stateModel.findOne({
              _id: updateShopDto.state,
            }).exec();
          }

          if (!state) {
            throw new HttpException('State not found', HttpStatus.BAD_REQUEST);
          }

          // Verify the state belongs to the country
          const countryId = country && country._id ? country._id.toString() : null;
          const stateCountryId = state && state.country ? state.country.toString() : null;
          const stateCountryIdNumeric = state && (state as any).country_id ? (state as any).country_id.toString() : null;
          
          if (stateCountryId !== countryId && stateCountryIdNumeric !== updateShopDto.country) {
            throw new HttpException(
              'State does not belong to the specified country',
              HttpStatus.BAD_REQUEST,
            );
          }
          
          // If city is also being updated
          if (updateShopDto.city) {
            // Try to find the city by numeric ID or ObjectId
            let city: any = null;
            const cityNumericId = Number(updateShopDto.city);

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
            if (!city && Types.ObjectId.isValid(updateShopDto.city)) {
              city = await this.cityModel.findOne({
                _id: updateShopDto.city,
              }).exec();
            }
            
            if (!city) {
              throw new HttpException('City not found', HttpStatus.BAD_REQUEST);
            }

            // Verify the city belongs to the state
            const stateId = state && state._id ? state._id.toString() : null;
            const cityStateId = city && city.state ? city.state.toString() : null;
            const cityStateIdNumeric = city && (city as any).state_id ? (city as any).state_id.toString() : null;
            
            if (cityStateId !== stateId && cityStateIdNumeric !== updateShopDto.state) {
              throw new HttpException(
                'City does not belong to the specified state',
                HttpStatus.BAD_REQUEST,
              );
            }
          }
        } else if (updateShopDto.city) {
          throw new HttpException('State must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      } else {
        if (updateShopDto.state) {
          throw new HttpException('Country must be specified when state is provided', HttpStatus.BAD_REQUEST);
        }
        if (updateShopDto.city) {
          throw new HttpException('Country and state must be specified when city is provided', HttpStatus.BAD_REQUEST);
        }
      }
      
      // Validate category and subcategory if provided
      if (updateShopDto.category) {
        if (!Types.ObjectId.isValid(updateShopDto.category)) {
          throw new HttpException('Invalid category ID', HttpStatus.BAD_REQUEST);
        }
        
        const category = await this.categoryModel
          .findOne({ _id: updateShopDto.category, archive: false })
          .exec();
        
        if (!category) {
          throw new HttpException('Category not found', HttpStatus.BAD_REQUEST);
        }
        
        // If subcategory is also being updated
        if (updateShopDto.subCategory) {
          if (!Types.ObjectId.isValid(updateShopDto.subCategory)) {
            throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
          }
          
          const subCategory = await this.subCategoryModel
            .findOne({
              _id: updateShopDto.subCategory,
              category: updateShopDto.category,
              archive: false,
            })
            .exec();
          
          if (!subCategory) {
            throw new HttpException(
              'Subcategory not found or does not belong to the specified category',
              HttpStatus.BAD_REQUEST,
            );
          }
        }
      } else if (updateShopDto.subCategory) {
        // If only subcategory is being updated, but not category
        // Verify subcategory belongs to current category
        if (!Types.ObjectId.isValid(updateShopDto.subCategory)) {
          throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
        }
        
        if (!shop.category) {
          throw new HttpException(
            'Cannot update subcategory without a category',
            HttpStatus.BAD_REQUEST,
          );
        }
        
        const subCategory = await this.subCategoryModel
          .findOne({
            _id: updateShopDto.subCategory,
            category: shop.category,
            archive: false,
          })
          .exec();
        
        if (!subCategory) {
          throw new HttpException(
            'Subcategory not found or does not belong to the current category',
            HttpStatus.BAD_REQUEST,
          );
        }
      }
      
      // Create DTO for user update (exclude shop-specific fields)
      const userUpdateData = {
        firstName: updateShopDto.firstName,
        lastName: updateShopDto.lastName,
        username: updateShopDto.username,
        email: updateShopDto.email,
        phone: updateShopDto.phone,
        password: updateShopDto.password,
        enabled: updateShopDto.enabled,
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
      
      // Update shop-specific fields
      if (updateShopDto.ownerName !== undefined) {
        shop.ownerName = updateShopDto.ownerName;
      }
      
      if (updateShopDto.address !== undefined) {
        shop.address = updateShopDto.address;
      }
      
      if (updateShopDto.country !== undefined) {
        shop.country = updateShopDto.country;
      }
      
      if (updateShopDto.state !== undefined) {
        shop.state = updateShopDto.state;
      }
      
      if (updateShopDto.city !== undefined) {
        shop.city = updateShopDto.city;
      }
      
      if (updateShopDto.category !== undefined) {
        shop.category = updateShopDto.category;
      }
      
      if (updateShopDto.subCategory !== undefined) {
        shop.subCategory = updateShopDto.subCategory;
      }
      
      await shop.save();
      
      // Return updated shop with user details
      return this.getShopWithUserDetails(shop);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update shop: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a shop by setting archive to true
   * @param keycloakId The Keycloak ID
   * @returns The deleted shop
   */
  async remove(keycloakId: string): Promise<any> {
    try {
      // Use the user service to soft delete the user
      const deletedUser = await this.userService.softDeleteUser(keycloakId);
      
      // Find the shop details to include in response without using populate for location fields
      // This avoids the ObjectId casting errors with numeric IDs
      const shop = await this.shopModel
        .findOne({ keycloakId })
        .populate('category', 'name')
        .populate('subCategory', 'name')
        .exec();
      
      if (!shop) {
        return deletedUser; // Just return the user if no shop details found
      }
      
      // Extract only the necessary user fields to avoid returning Mongoose document internals
      // Cast to any to access document properties not in the interface
      const userDoc = deletedUser as any;
      const cleanUserData = {
        _id: userDoc._id,
        firstName: userDoc.firstName,
        lastName: userDoc.lastName,
        username: userDoc.username,
        keycloakId: userDoc.keycloakId,
        email: userDoc.email,
        phone: userDoc.phone,
        enabled: userDoc.enabled,
        role: userDoc.role,
        archive: userDoc.archive,
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt
      };
      
      // Get location data safely using direct MongoDB queries for numeric IDs
      let country: any = null;
      let state: any = null;
      let city: any = null;
      
      // Handle country - try numeric ID first, then ObjectId
      if (shop.country) {
        const countryId = shop.country;
        const numericId = Number(countryId);
        
        if (!isNaN(numericId)) {
          // Try with direct numeric query to MongoDB collection
          country = await this.countryModel.collection.findOne({ _id: numericId } as any);
          if (country) {
            // Convert to Mongoose document
            country = await this.countryModel.hydrate(country);
          }
        }
        
        // If not found and it's a valid ObjectId, try by ObjectId
        if (!country && Types.ObjectId.isValid(countryId.toString())) {
          country = await this.countryModel.findById(countryId).exec();
        }
      }
      
      // Handle state - try numeric ID first, then ObjectId
      if (shop.state) {
        const stateId = shop.state;
        const numericId = Number(stateId);
        
        if (!isNaN(numericId)) {
          // Try with direct numeric query
          state = await this.stateModel.collection.findOne({ _id: numericId } as any);
          if (state) {
            // Convert to Mongoose document
            state = await this.stateModel.hydrate(state);
          }
        }
        
        // If not found and it's a valid ObjectId, try by ObjectId
        if (!state && Types.ObjectId.isValid(stateId.toString())) {
          state = await this.stateModel.findById(stateId).exec();
        }
      }
      
      // Handle city - try numeric ID first, then ObjectId
      if (shop.city) {
        const cityId = shop.city;
        const numericId = Number(cityId);
        
        if (!isNaN(numericId)) {
          // Try with direct numeric query
          city = await this.cityModel.collection.findOne({ _id: numericId } as any);
          if (city) {
            // Convert to Mongoose document
            city = await this.cityModel.hydrate(city);
          }
        }
        
        // If not found and it's a valid ObjectId, try by ObjectId
        if (!city && Types.ObjectId.isValid(cityId.toString())) {
          city = await this.cityModel.findById(cityId).exec();
        }
      }
      
      // Get category and subcategory data safely
      const category = shop.category ? 
        (typeof shop.category === 'object' ? shop.category : null) : null;
      
      const subCategory = shop.subCategory ? 
        (typeof shop.subCategory === 'object' ? shop.subCategory : null) : null;
      
      // Return clean response with only necessary data
      return {
        ...cleanUserData,
        ownerName: shop.ownerName,
        address: shop.address,
        country: shop.country,
        countryName: country ? country.name : null,
        state: shop.state,
        stateName: state ? state.name : null,
        city: shop.city,
        cityName: city ? city.name : null,
        category: category ? (category as any)._id || shop.category : null,
        categoryName: category ? (category as any).name : null,
        subCategory: subCategory ? (subCategory as any)._id || shop.subCategory : null,
        subCategoryName: subCategory ? (subCategory as any).name : null
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete shop: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Helper method to get shop with user details
   * @param shop The shop record
   * @returns Combined shop and user data
   */
  private async getShopWithUserDetails(shop: Shop): Promise<any> {
    try {
      // Get user data
      const user = await this.userService.findOne(shop.keycloakId);
      
      if (!user) {
        throw new HttpException('User not found for shop', HttpStatus.NOT_FOUND);
      }

      let country: any = null;
      let state: any = null;
      let city: any = null;
      
      // Populate category and subcategory data
      //await shop.populate('country', 'name');
      //await shop.populate('state', 'name');
      //await shop.populate('city', 'name');
      await shop.populate('category', 'name');
      await shop.populate('subCategory', 'name');
      
      // Create a safe plain object from user document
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
      
      if (shop.country) {
        const countryId = shop.country;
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
      
      if (shop.state) {
        const stateId = shop.state;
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
      
      if (shop.city) {
        const cityId = shop.city;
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
      
      // Get category and subcategory data safely
      const category = shop.category ? 
        (typeof shop.category === 'object' ? shop.category : null) : null;
      
      const subCategory = shop.subCategory ? 
        (typeof shop.subCategory === 'object' ? shop.subCategory : null) : null;
      
      // Combine user and shop data
      return {
        ...userObj,
        ownerName: shop.ownerName,
        address: shop.address,
        country: shop.country,
        countryName: country && country.name ? country.name : null,
        state: shop.state,
        stateName: state && state.name ? state.name : null,
        city: shop.city,
        cityName: city && city.name ? city.name : null,
        category: category ? (category as any)._id || shop.category : null,
        categoryName: category ? (category as any).name : null,
        subCategory: subCategory ? (subCategory as any)._id || shop.subCategory : null,
        subCategoryName: subCategory ? (subCategory as any).name : null,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to get shop details: ${error.message}`,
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

  /**
   * Get categories for dropdown selection
   * @returns List of categories with ID and name
   */
  async getCategoriesForDropdown(): Promise<any> {
    try {
      const categories = await this.categoryModel
        .find({ archive: false })
        .select('_id name')
        .sort({ name: 1 })
        .exec();

      return { categories };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch categories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get subcategories for dropdown selection based on category
   * @param categoryId Category ID to filter subcategories
   * @returns List of subcategories with ID and name
   */
  async getSubCategoriesForDropdown(categoryId: string): Promise<any> {
    try {
      if (!Types.ObjectId.isValid(categoryId)) {
        throw new HttpException('Invalid category ID', HttpStatus.BAD_REQUEST);
      }

      const subCategories = await this.subCategoryModel
        .find({ category: categoryId, archive: false })
        .select('_id name')
        .sort({ name: 1 })
        .exec();

      return { subCategories };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch subcategories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}