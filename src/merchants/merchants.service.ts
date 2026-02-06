import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Merchant } from './schemas/merchant.schema';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { UpdateMerchantDto } from './dto/update-merchant.dto';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { Category } from '../categories/categories.schema';
import { SubCategory } from '../sub-categories/sub-categories.schema';

@Injectable()
export class MerchantsService {
  constructor(
    @InjectModel(Merchant.name) private readonly merchantModel: Model<Merchant>,
    @InjectModel(Category.name) private readonly categoryModel: Model<Category>,
    @InjectModel(SubCategory.name) private readonly subCategoryModel: Model<SubCategory>,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Create a new merchant with associated user account
   * @param createMerchantDto The merchant data
   * @returns The created merchant with user details
   */
  async create(createMerchantDto: CreateMerchantDto): Promise<any> {
    try {
      // Validate category and subcategory if provided
      if (createMerchantDto.category) {
        if (!Types.ObjectId.isValid(createMerchantDto.category)) {
          throw new HttpException('Invalid category ID', HttpStatus.BAD_REQUEST);
        }

        const category = await this.categoryModel
          .findOne({ _id: createMerchantDto.category, archive: false })
          .exec();

        if (!category) {
          throw new HttpException('Category not found', HttpStatus.BAD_REQUEST);
        }

        // If subcategory is provided, validate it belongs to the selected category
        if (createMerchantDto.subCategory) {
          if (!Types.ObjectId.isValid(createMerchantDto.subCategory)) {
            throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
          }

          const subCategory = await this.subCategoryModel
            .findOne({
              _id: createMerchantDto.subCategory,
              category: createMerchantDto.category,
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
      } else if (createMerchantDto.subCategory) {
        // Cannot have subcategory without category
        throw new HttpException(
          'Cannot specify subcategory without a category',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Create user with merchant role
      const createUserDto: CreateUserDto = {
        firstName: createMerchantDto.firstName,
        lastName: createMerchantDto.lastName,
        username: createMerchantDto.username,
        email: createMerchantDto.email,
        phone: createMerchantDto.phone,
        password: createMerchantDto.password,
        role: ['merchant'], // Fixed role for merchants
        enabled: true // Enable by default
      };

      // Create the user with merchant role
      const user = await this.usersService.createUser(createUserDto);

      // Create merchant record
      const merchant = new this.merchantModel({
        keycloakId: user.keycloakId,
        businessName: createMerchantDto.businessName,
        address: createMerchantDto.address,
        category: createMerchantDto.category,
        subCategory: createMerchantDto.subCategory,
        pincode: createMerchantDto.pincode,
        state: createMerchantDto.state,
        country: createMerchantDto.country,
        typeOfEntity: createMerchantDto.typeOfEntity,
        panNumber: createMerchantDto.panNumber,
        gstNumber: createMerchantDto.gstNumber,
        authorizedSignatory: createMerchantDto.authorizedSignatory,
        accountsContact: createMerchantDto.accountsContact,
        deliveryContact: createMerchantDto.deliveryContact,
        bankAccountDetails: createMerchantDto.bankAccountDetails,
        gstPercentage: createMerchantDto.gstPercentage ?? 0,
        otherTaxes: createMerchantDto.otherTaxes ?? 0,
        packagingCharges: createMerchantDto.packagingCharges ?? 0,
        insuranceCharges: createMerchantDto.insuranceCharges ?? 0,
        deliveryCharges: createMerchantDto.deliveryCharges ?? 0,
        installationCharges: createMerchantDto.installationCharges ?? 0,
      });

      const savedMerchant = await merchant.save();

      // Return combined merchant and user data
      return this.getMerchantWithUserDetails(savedMerchant);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create merchant: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all non-archived merchants with pagination
   * @param page Page number (1-based)
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort direction
   * @param searchTerm Search term for filtering
   * @returns Paginated list of merchants with user details
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ merchants: any[]; total: number }> {
    try {
      // Step 1: Get all merchant keycloakIds
      const merchantRecords = await this.merchantModel.find({}, { keycloakId: 1 }).lean().exec();
      if (!merchantRecords.length) {
        return { merchants: [], total: 0 };
      }
      const merchantKeycloakIds = merchantRecords.map(m => m.keycloakId);

      // Step 2: Build user query for merchant role and optional search
      const userQuery: any = {
        keycloakId: { $in: merchantKeycloakIds },
        role: { $in: ['merchant'] },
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
      const users = await this.usersService['userModel']
        .find(userQuery)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec();
      const total = await this.usersService['userModel'].countDocuments(userQuery).exec();

      // Step 5: Get merchant details for each user
      const merchantsWithDetails = await Promise.all(
        users.map(async (user) => {
          const merchantDetails = await this.merchantModel
            .findOne({ keycloakId: user.keycloakId })
            .populate('category', 'name')
            .populate('subCategory', 'name')
            .exec();
          if (!merchantDetails) return null;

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

          // --- Category and subcategory population ---
          const category = merchantDetails.category && typeof merchantDetails.category === 'object'
            ? merchantDetails.category : null;
          const subCategory = merchantDetails.subCategory && typeof merchantDetails.subCategory === 'object'
            ? merchantDetails.subCategory : null;

          return {
            ...userObj,
            businessName: merchantDetails.businessName,
            address: merchantDetails.address,
            category: category ? (category as any)._id || merchantDetails.category : null,
            categoryName: category ? (category as any).name : null,
            subCategory: subCategory ? (subCategory as any)._id || merchantDetails.subCategory : null,
            subCategoryName: subCategory ? (subCategory as any).name : null,
            pincode: merchantDetails.pincode,
            state: merchantDetails.state,
            country: merchantDetails.country,
            typeOfEntity: merchantDetails.typeOfEntity,
            panNumber: merchantDetails.panNumber,
            gstNumber: merchantDetails.gstNumber,
            authorizedSignatory: merchantDetails.authorizedSignatory,
            accountsContact: merchantDetails.accountsContact,
            deliveryContact: merchantDetails.deliveryContact,
            bankAccountDetails: merchantDetails.bankAccountDetails,
            gstPercentage: merchantDetails.gstPercentage,
            otherTaxes: merchantDetails.otherTaxes,
            packagingCharges: merchantDetails.packagingCharges,
            insuranceCharges: merchantDetails.insuranceCharges,
            deliveryCharges: merchantDetails.deliveryCharges,
            installationCharges: merchantDetails.installationCharges,
          };
        })
      );
      const validMerchants = merchantsWithDetails.filter(m => m !== null);
      return { merchants: validMerchants, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch merchants: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a merchant by keycloakId
   * @param keycloakId The Keycloak ID
   * @returns The merchant with user details
   */
  async findOne(keycloakId: string): Promise<any> {
    try {
      // Find the user
      const user = await this.usersService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Merchant not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has merchant role
      if (!user.role.includes('merchant')) {
        throw new HttpException('User is not a merchant', HttpStatus.BAD_REQUEST);
      }
      
      // Find the merchant details
      const merchant = await this.merchantModel
        .findOne({ keycloakId })
        .populate('category', 'name')
        .populate('subCategory', 'name')
        .exec();
      
      if (!merchant) {
        throw new HttpException('Merchant details not found', HttpStatus.NOT_FOUND);
      }
      
      // Create a safe plain object from user document
      const userObj = { ...user } as Record<string, any>;
      
      // Get category and subcategory data safely
      const category = merchant.category ? 
        (typeof merchant.category === 'object' ? merchant.category : null) : null;
      
      const subCategory = merchant.subCategory ? 
        (typeof merchant.subCategory === 'object' ? merchant.subCategory : null) : null;
      
      // Combine user and merchant data
      return {
        ...userObj,
        businessName: merchant.businessName,
        address: merchant.address,
        category: category ? (category as any)._id || merchant.category : null,
        categoryName: category ? (category as any).name : null,
        subCategory: subCategory ? (subCategory as any)._id || merchant.subCategory : null,
        subCategoryName: subCategory ? (subCategory as any).name : null,
        pincode: merchant.pincode,
        state: merchant.state,
        country: merchant.country,
        typeOfEntity: merchant.typeOfEntity,
        panNumber: merchant.panNumber,
        gstNumber: merchant.gstNumber,
        authorizedSignatory: merchant.authorizedSignatory,
        accountsContact: merchant.accountsContact,
        deliveryContact: merchant.deliveryContact,
        bankAccountDetails: merchant.bankAccountDetails,
        gstPercentage: merchant.gstPercentage,
        otherTaxes: merchant.otherTaxes,
        packagingCharges: merchant.packagingCharges,
        insuranceCharges: merchant.insuranceCharges,
        deliveryCharges: merchant.deliveryCharges,
        installationCharges: merchant.installationCharges,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch merchant: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a merchant and their user account
   * @param keycloakId The Keycloak ID
   * @param updateMerchantDto The update data
   * @returns The updated merchant with user details
   */
  async update(keycloakId: string, updateMerchantDto: UpdateMerchantDto): Promise<any> {
    try {
      // Find the user
      const user = await this.usersService.findOne(keycloakId);
      
      if (!user) {
        throw new HttpException('Merchant not found', HttpStatus.NOT_FOUND);
      }
      
      // Verify user has merchant role
      if (!user.role.includes('merchant')) {
        throw new HttpException('User is not a merchant', HttpStatus.BAD_REQUEST);
      }
      
      // Find merchant details
      const merchant = await this.merchantModel.findOne({ keycloakId }).exec();
      
      if (!merchant) {
        throw new HttpException('Merchant details not found', HttpStatus.NOT_FOUND);
      }
      
      // Validate category and subcategory if provided
      if (updateMerchantDto.category) {
        if (!Types.ObjectId.isValid(updateMerchantDto.category)) {
          throw new HttpException('Invalid category ID', HttpStatus.BAD_REQUEST);
        }
        
        const category = await this.categoryModel
          .findOne({ _id: updateMerchantDto.category, archive: false })
          .exec();
        
        if (!category) {
          throw new HttpException('Category not found', HttpStatus.BAD_REQUEST);
        }
        
        // If subcategory is also being updated
        if (updateMerchantDto.subCategory) {
          if (!Types.ObjectId.isValid(updateMerchantDto.subCategory)) {
            throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
          }
          
          const subCategory = await this.subCategoryModel
            .findOne({
              _id: updateMerchantDto.subCategory,
              category: updateMerchantDto.category,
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
      } else if (updateMerchantDto.subCategory) {
        // If only subcategory is being updated, but not category
        // Verify subcategory belongs to current category
        if (!Types.ObjectId.isValid(updateMerchantDto.subCategory)) {
          throw new HttpException('Invalid subcategory ID', HttpStatus.BAD_REQUEST);
        }
        
        if (!merchant.category) {
          throw new HttpException(
            'Cannot update subcategory without a category',
            HttpStatus.BAD_REQUEST,
          );
        }
        
        const subCategory = await this.subCategoryModel
          .findOne({
            _id: updateMerchantDto.subCategory,
            category: merchant.category,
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
      
      // Create DTO for user update (exclude merchant-specific fields)
      const userUpdateData = {
        firstName: updateMerchantDto.firstName,
        lastName: updateMerchantDto.lastName,
        username: updateMerchantDto.username,
        email: updateMerchantDto.email,
        phone: updateMerchantDto.phone,
        password: updateMerchantDto.password,
        enabled: updateMerchantDto.enabled,
      };
      
      // Remove undefined fields
      Object.keys(userUpdateData).forEach(key => {
        if (userUpdateData[key] === undefined) {
          delete userUpdateData[key];
        }
      });
      
      // Update user if there are user fields to update
      if (Object.keys(userUpdateData).length > 0) {
        await this.usersService.updateUser(keycloakId, userUpdateData);
      }
      
      // Update merchant-specific fields
      if (updateMerchantDto.businessName !== undefined) {
        merchant.businessName = updateMerchantDto.businessName;
      }
      
      if (updateMerchantDto.address !== undefined) {
        merchant.address = updateMerchantDto.address;
      }
      
      if (updateMerchantDto.category !== undefined) {
        merchant.category = updateMerchantDto.category;
      }
      
      if (updateMerchantDto.subCategory !== undefined) {
        merchant.subCategory = updateMerchantDto.subCategory;
      }

      if (updateMerchantDto.pincode !== undefined) {
        merchant.pincode = updateMerchantDto.pincode;
      }

      if (updateMerchantDto.state !== undefined) {
        merchant.state = updateMerchantDto.state;
      }

      if (updateMerchantDto.country !== undefined) {
        merchant.country = updateMerchantDto.country;
      }

      if (updateMerchantDto.typeOfEntity !== undefined) {
        merchant.typeOfEntity = updateMerchantDto.typeOfEntity;
      }

      if (updateMerchantDto.panNumber !== undefined) {
        merchant.panNumber = updateMerchantDto.panNumber;
      }

      if (updateMerchantDto.gstNumber !== undefined) {
        merchant.gstNumber = updateMerchantDto.gstNumber;
      }

      if (updateMerchantDto.authorizedSignatory !== undefined) {
        merchant.authorizedSignatory = updateMerchantDto.authorizedSignatory;
      }

      if (updateMerchantDto.accountsContact !== undefined) {
        merchant.accountsContact = updateMerchantDto.accountsContact;
      }

      if (updateMerchantDto.deliveryContact !== undefined) {
        merchant.deliveryContact = updateMerchantDto.deliveryContact;
      }

      if (updateMerchantDto.bankAccountDetails !== undefined) {
        merchant.bankAccountDetails = updateMerchantDto.bankAccountDetails;
      }

      if (updateMerchantDto.gstPercentage !== undefined) {
        merchant.gstPercentage = updateMerchantDto.gstPercentage;
      }

      if (updateMerchantDto.otherTaxes !== undefined) {
        merchant.otherTaxes = updateMerchantDto.otherTaxes;
      }

      if (updateMerchantDto.packagingCharges !== undefined) {
        merchant.packagingCharges = updateMerchantDto.packagingCharges;
      }

      if (updateMerchantDto.insuranceCharges !== undefined) {
        merchant.insuranceCharges = updateMerchantDto.insuranceCharges;
      }

      if (updateMerchantDto.deliveryCharges !== undefined) {
        merchant.deliveryCharges = updateMerchantDto.deliveryCharges;
      }

      if (updateMerchantDto.installationCharges !== undefined) {
        merchant.installationCharges = updateMerchantDto.installationCharges;
      }
      
      await merchant.save();
      
      // Return updated merchant with user details
      return this.getMerchantWithUserDetails(merchant);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update merchant: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a merchant by setting archive to true
   * @param keycloakId The Keycloak ID
   * @returns The deleted merchant
   */
  async remove(keycloakId: string): Promise<any> {
    try {
      // Use the user service to soft delete the user
      const deletedUser = await this.usersService.softDeleteUser(keycloakId);
      
      // Find the merchant details to include in response
      const merchant = await this.merchantModel
        .findOne({ keycloakId })
        .populate('category', 'name')
        .populate('subCategory', 'name')
        .exec();
      
      if (!merchant) {
        return deletedUser; // Just return the user if no merchant details found
      }
      
      // Create a safe plain object from user document
      const userObj = { ...deletedUser } as Record<string, any>;
      
      // Get category and subcategory data safely
      const category = merchant.category ? 
        (typeof merchant.category === 'object' ? merchant.category : null) : null;
      
      const subCategory = merchant.subCategory ? 
        (typeof merchant.subCategory === 'object' ? merchant.subCategory : null) : null;
      
      // Combine user and merchant data for response
      return {
        ...userObj,
        businessName: merchant.businessName,
        address: merchant.address,
        category: category ? (category as any)._id || merchant.category : null,
        categoryName: category ? (category as any).name : null,
        subCategory: subCategory ? (subCategory as any)._id || merchant.subCategory : null,
        subCategoryName: subCategory ? (subCategory as any).name : null,
        pincode: merchant.pincode,
        state: merchant.state,
        country: merchant.country,
        typeOfEntity: merchant.typeOfEntity,
        panNumber: merchant.panNumber,
        gstNumber: merchant.gstNumber,
        authorizedSignatory: merchant.authorizedSignatory,
        accountsContact: merchant.accountsContact,
        deliveryContact: merchant.deliveryContact,
        bankAccountDetails: merchant.bankAccountDetails,
        gstPercentage: merchant.gstPercentage,
        otherTaxes: merchant.otherTaxes,
        packagingCharges: merchant.packagingCharges,
        insuranceCharges: merchant.insuranceCharges,
        deliveryCharges: merchant.deliveryCharges,
        installationCharges: merchant.installationCharges,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete merchant: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Helper method to get merchant with user details
   * @param merchant The merchant record
   * @returns Combined merchant and user data
   */
  private async getMerchantWithUserDetails(merchant: Merchant): Promise<any> {
    try {
      // Get user data
      const user = await this.usersService.findOne(merchant.keycloakId);
      
      if (!user) {
        throw new HttpException('User not found for merchant', HttpStatus.NOT_FOUND);
      }
      
      // Populate category and subcategory data
      await merchant.populate('category', 'name');
      await merchant.populate('subCategory', 'name');
      
      // Create a safe plain object from user document
      const userObj = { ...user } as Record<string, any>;
      
      // Get category and subcategory data safely
      const category = merchant.category ? 
        (typeof merchant.category === 'object' ? merchant.category : null) : null;
      
      const subCategory = merchant.subCategory ? 
        (typeof merchant.subCategory === 'object' ? merchant.subCategory : null) : null;
      
      // Combine user and merchant data
      return {
        ...userObj,
        businessName: merchant.businessName,
        address: merchant.address,
        category: category ? (category as any)._id || merchant.category : null,
        categoryName: category ? (category as any).name : null,
        subCategory: subCategory ? (subCategory as any)._id || merchant.subCategory : null,
        subCategoryName: subCategory ? (subCategory as any).name : null,
        pincode: merchant.pincode,
        state: merchant.state,
        country: merchant.country,
        typeOfEntity: merchant.typeOfEntity,
        panNumber: merchant.panNumber,
        gstNumber: merchant.gstNumber,
        authorizedSignatory: merchant.authorizedSignatory,
        accountsContact: merchant.accountsContact,
        deliveryContact: merchant.deliveryContact,
        bankAccountDetails: merchant.bankAccountDetails,
        gstPercentage: merchant.gstPercentage,
        otherTaxes: merchant.otherTaxes,
        packagingCharges: merchant.packagingCharges,
        insuranceCharges: merchant.insuranceCharges,
        deliveryCharges: merchant.deliveryCharges,
        installationCharges: merchant.installationCharges,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to get merchant details: ${error.message}`,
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
