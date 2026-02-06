import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AttributeGroupsService } from '../attribute-groups/attribute-groups.service';
import { AttributeType } from '../attributes/attributes.schema';
import { AttributesService } from '../attributes/attributes.service';
import { CategoriesService } from '../categories/categories.service';
import { SubCategoriesService } from '../sub-categories/sub-categories.service';
import { WorkGroupsService } from '../work-groups/work-groups.service';
import { WorkTasksService } from '../work-tasks/work-tasks.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './products.schema';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    private readonly categoriesService: CategoriesService,
    private readonly subCategoriesService: SubCategoriesService,
    private readonly workGroupsService: WorkGroupsService,
    private readonly workTasksService: WorkTasksService,
    private readonly attributeGroupsService: AttributeGroupsService,
    private readonly attributesService: AttributesService,
  ) {}

  /**
   * Create a new product with validated relationships
   * @param createProductDto The product data
   * @returns The created product
   */
  async create(createProductDto: CreateProductDto): Promise<Product> {
    try {
      // Validate SKU uniqueness
      const existingProduct = await this.productModel
        .findOne({ sku: createProductDto.sku, archive: false })
        .exec();

      if (existingProduct) {
        throw new HttpException(
          `A product with SKU ${createProductDto.sku} already exists`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate category exists and is not archived
      await this.validateCategory(createProductDto.category);

      // Validate subcategory exists, is not archived, and belongs to the category
      await this.validateSubCategory(
        createProductDto.subCategory,
        createProductDto.category,
      );

      // Validate workGroup exists and is not archived
      await this.validateWorkGroup(createProductDto.workGroup);

      // Validate workTask exists, is not archived, and belongs to the workGroup
      await this.validateWorkTask(
        createProductDto.workTask,
        createProductDto.workGroup,
      );

      // Validate attribute values against the subcategory's attribute groups
      await this.validateAttributeValues(
        createProductDto.attributeValues,
        createProductDto.subCategory,
      );

      // Create and save the new product
      const newProduct = new this.productModel(createProductDto);
      return await newProduct.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all products with pagination, sorting, and filtering
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name, sku, brand, or model
   * @param categoryId Filter by category ID
   * @param subCategoryId Filter by subcategory ID
   * @returns Products with pagination metadata
   */
  async findAll(
    page = 1,
    limit = 10,
    sortField = 'createdAt',
    sortOrder = 'desc',
    search?: string,
    categoryId?: string,
    subCategoryId?: string,
  ): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const query: any = { archive: false };

      // Add search if provided
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { sku: { $regex: search, $options: 'i' } },
          { brand: { $regex: search, $options: 'i' } },
          { model: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      // Add category filter if provided
      if (categoryId) {
        query.category = categoryId;
      }

      // Add subcategory filter if provided
      if (subCategoryId) {
        query.subCategory = subCategoryId;
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;

      // Execute query with pagination and sorting
      const products = await this.productModel
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('category', 'name')
        .populate('subCategory', 'name')
        .populate('workGroup', 'name')
        .populate('workTask', 'name')
        .populate({
          path: 'attributeValues.attribute',
          select: 'name',
          strictPopulate: false // Add this option to allow population even if path is not strictly in schema
        })
        .lean() // Convert to plain JavaScript objects
        .exec();

      // Get total count for pagination
      const total = await this.productModel.countDocuments(query).exec();

      return {
        products,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch products: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find a single product by ID
   * @param id Product ID
   * @returns The found product
   */
  async findOne(id: string): Promise<Product> {
    try {
      const product = await this.productModel
        .findOne({ _id: id, archive: false })
        .populate('category', 'name description')
        .populate('subCategory', 'name description')
        .populate('workGroup', 'name description')
        .populate('workTask', 'name description targetDays bufferDays poDays')
        .populate({
          path: 'attributeValues.attribute',
          select: 'name description type options',
          strictPopulate: false // Add this option to allow population even if path is not strictly in schema
        })
        .lean() // Convert to plain JavaScript object for more flexibility
        .exec();

      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      return product;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a product
   * @param id Product ID
   * @param updateProductDto Updated product data
   * @returns The updated product
   */
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    try {
      // Find the product to update
      const product = await this.productModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      // Check SKU uniqueness if it's being updated
      if (
        updateProductDto.sku &&
        updateProductDto.sku !== product.sku
      ) {
        const existingProduct = await this.productModel
          .findOne({
            sku: updateProductDto.sku,
            archive: false,
            _id: { $ne: id },
          })
          .exec();

        if (existingProduct) {
          throw new HttpException(
            `A product with SKU ${updateProductDto.sku} already exists`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validate category if provided
      if (updateProductDto.category) {
        await this.validateCategory(updateProductDto.category);
      }

      // Determine which category to use for subcategory validation
      const categoryToUse = updateProductDto.category || (typeof product.category === 'string' ? product.category : (product.category as any)._id.toString());

      // Validate subcategory if provided
      if (updateProductDto.subCategory) {
        await this.validateSubCategory(
          updateProductDto.subCategory,
          categoryToUse,
        );
      }

      // Validate workGroup if provided
      if (updateProductDto.workGroup) {
        await this.validateWorkGroup(updateProductDto.workGroup);
      }

      // Determine which workGroup to use for workTask validation
      const workGroupToUse = updateProductDto.workGroup || (typeof product.workGroup === 'string' ? product.workGroup : (product.workGroup as any)._id.toString());

      // Validate workTask if provided
      if (updateProductDto.workTask) {
        await this.validateWorkTask(
          updateProductDto.workTask,
          workGroupToUse,
        );
      }

      // Validate attribute values if provided
      if (updateProductDto.attributeValues) {
        const subCategoryToUse = updateProductDto.subCategory || (typeof product.subCategory === 'string' ? product.subCategory : (product.subCategory as any)._id.toString());
        await this.validateAttributeValues(
          updateProductDto.attributeValues,
          subCategoryToUse,
        );
      }

      // Update fields if provided
      if (updateProductDto.name !== undefined) product.name = updateProductDto.name;
      if (updateProductDto.sku !== undefined) product.sku = updateProductDto.sku;
      if (updateProductDto.price !== undefined) product.price = updateProductDto.price;
      if (updateProductDto.brand !== undefined) product.brand = updateProductDto.brand;
      if (updateProductDto.modelName !== undefined) product.modelName = updateProductDto.modelName;
      if (updateProductDto.coohomId !== undefined) product.coohomId = updateProductDto.coohomId;
      if (updateProductDto.description !== undefined) product.description = updateProductDto.description;
      if (updateProductDto.thumbnail !== undefined) product.thumbnail = updateProductDto.thumbnail;
      if (updateProductDto.category !== undefined) product.category = updateProductDto.category as any;
      if (updateProductDto.subCategory !== undefined) product.subCategory = updateProductDto.subCategory as any;
      if (updateProductDto.workGroup !== undefined) product.workGroup = updateProductDto.workGroup as any;
      if (updateProductDto.workTask !== undefined) product.workTask = updateProductDto.workTask as any;
      if (updateProductDto.attributeValues !== undefined) product.attributeValues = updateProductDto.attributeValues as any;

      // Save and return updated product
      return await product.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Soft delete a product by setting archive to true
   * @param id Product ID
   * @returns The deleted product
   */
  async remove(id: string): Promise<Product> {
    try {
      const product = await this.productModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      // Soft delete
      product.archive = true;
      return await product.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get categories for dropdown selection
   * @returns List of categories with id and name
   */
  async getCategoriesForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const categories = await this.categoriesService.findAll(1, 1000);
      return categories.categories.map((category: any) => ({
        id: category._id.toString(),
        name: category.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch categories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get subcategories for a specific category
   * @param categoryId The category ID
   * @returns List of subcategories with id and name
   */
  async getSubCategoriesForSelection(
    categoryId: string,
  ): Promise<{ id: string; name: string }[]> {
    try {
      // Validate category
      await this.validateCategory(categoryId);

      // Get subcategories for this category
      const subCategories = await this.subCategoriesService.findAll(
        1,
        1000,
        'name',
        'asc',
        undefined,
        categoryId,
      );

      return subCategories.subCategories.map((subCategory: any) => ({
        id: subCategory._id.toString(),
        name: subCategory.name,
      }));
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

  /**
   * Get work groups for dropdown selection
   * @returns List of work groups with id and name
   */
  async getWorkGroupsForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const workGroups = await this.workGroupsService.findAll(1, 1000);
      return workGroups.workGroups.map((workGroup: any) => ({
        id: workGroup._id.toString(),
        name: workGroup.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch work groups: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get work tasks for a specific work group
   * @param workGroupId The work group ID
   * @returns List of work tasks with id and name
   */
  async getWorkTasksForSelection(
    workGroupId: string,
  ): Promise<{ id: string; name: string }[]> {
    try {
      // Validate work group
      await this.validateWorkGroup(workGroupId);

      // Get work tasks for this work group
      const workTasks = await this.workTasksService.findAll(
        1,
        1000,
        'name',
        'asc',
        undefined,
        workGroupId,
      );

      return workTasks.workTasks.map((workTask: any) => ({
        id: workTask._id.toString(),
        name: workTask.name,
      }));
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch work tasks: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get attributes information for a subcategory
   * @param subCategoryId The subcategory ID
   * @returns Attributes information organized by attribute groups
   */
  async getAttributesForSubCategory(
    subCategoryId: string,
  ): Promise<Array<{
    id: string;
    name: string;
    attributes: Array<{
      id: string;
      name: string;
      type: AttributeType;
      options?: string[];
      order: number;
    }>;
  }>> {
    try {
      // Get the subcategory
      const subCategory = await this.subCategoriesService.findOne(subCategoryId);
      const attributeGroupIds = (subCategory as any).attributeGroups || [];

      // Result array
      const result: Array<{
        id: string;
        name: string;
        attributes: Array<{
          id: string;
          name: string;
          type: AttributeType;
          options?: string[];
          order: number;
        }>;
      }> = [];

      // Process each attribute group
      for (const agId of attributeGroupIds) {
        // Handle different formats of attributeGroup references
        let attributeGroupId;
        if (typeof agId === 'string') {
          attributeGroupId = agId;
        } else if (agId && typeof agId === 'object') {
          // Handle object references with _id property
          attributeGroupId = agId._id ? agId._id.toString() : agId.toString();
        } else {
          attributeGroupId = String(agId);
        }
        
        // Use try-catch to handle any errors with attribute group lookups
        let attributeGroup;
        try {
          attributeGroup = await this.attributeGroupsService.findOne(attributeGroupId);
        } catch (error) {
          console.error(`Error finding attribute group ${attributeGroupId}: ${error.message}`);
          continue; // Skip this attribute group and move to the next one
        }
        
        if (!attributeGroup) {
          console.warn(`Attribute group ${attributeGroupId} not found or archived`);
          continue; // Skip this attribute group and move to the next one
        }
        
        const attributeItems = (attributeGroup as any).attributes || [];
        const attributes: Array<{
          id: string;
          name: string;
          type: AttributeType;
          options?: string[];
          order: number;
        }> = [];

        // Process each attribute in this group
        for (const attrItem of attributeItems) {
          // Handle different attribute reference formats
          let attributeId;
          
          // Check for attributeId property (new schema)
          if (attrItem.attributeId) {
            attributeId = typeof attrItem.attributeId === 'string'
              ? attrItem.attributeId
              : attrItem.attributeId.toString();
          }
          // Check for attribute property (old schema)
          else if (attrItem.attribute) {
            attributeId = typeof attrItem.attribute === 'string'
              ? attrItem.attribute
              : (attrItem.attribute as any)._id?.toString();
          }
          // Check for attributeDetails property (populated data)
          else if (attrItem.attributeDetails && attrItem.attributeDetails._id) {
            attributeId = attrItem.attributeDetails._id.toString();
          }
          // Skip if no valid ID format is found
          else {
            console.error('Attribute item has no recognizable ID field', attrItem);
            continue;
          }
          
          const attribute = await this.attributesService.findOne(attributeId);
          const attributeAny = attribute as any; // Cast to any to access properties safely
          
          attributes.push({
            id: attributeId,
            name: attribute.name,
            type: attribute.type,
            options: attributeAny.options || [], // Access options safely through any type
            order: attrItem.order,
          });
        }

        // Sort attributes by order using typed variables
        attributes.sort((a, b) => a.order - b.order);

        // Add the attribute group with its attributes to the result
        result.push({
          id: attributeGroupId,
          name: attributeGroup.name,
          attributes,
        });
      }

      return result;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to fetch attributes: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate a category exists and is not archived
   * @param categoryId Category ID
   */
  private async validateCategory(categoryId: string): Promise<void> {
    try {
      await this.categoriesService.findOne(categoryId);
    } catch (error) {
      throw new HttpException(
        `Category with id ${categoryId} does not exist or is archived`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Validate a subcategory exists, is not archived, and belongs to the given category
   * @param subCategoryId SubCategory ID
   * @param categoryId Category ID
   */
  private async validateSubCategory(
    subCategoryId: string,
    categoryId: string,
  ): Promise<void> {
    try {
      const subCategory = await this.subCategoriesService.findOne(subCategoryId);
      const subCategoryCategoryId = (subCategory as any).category;
      
      // Convert to string if it's an object
      const subCatCategoryIdStr = typeof subCategoryCategoryId === 'string' 
        ? subCategoryCategoryId 
        : (subCategoryCategoryId as any)._id.toString();
      
      if (subCatCategoryIdStr !== categoryId) {
        throw new HttpException(
          `SubCategory ${subCategoryId} does not belong to category ${categoryId}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `SubCategory with id ${subCategoryId} does not exist or is archived`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Validate a work group exists and is not archived
   * @param workGroupId WorkGroup ID
   */
  private async validateWorkGroup(workGroupId: string): Promise<void> {
    try {
      await this.workGroupsService.findOne(workGroupId);
    } catch (error) {
      throw new HttpException(
        `WorkGroup with id ${workGroupId} does not exist or is archived`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Validate a work task exists, is not archived, and belongs to the given work group
   * @param workTaskId WorkTask ID
   * @param workGroupId WorkGroup ID
   */
  private async validateWorkTask(
    workTaskId: string,
    workGroupId: string,
  ): Promise<void> {
    try {
      const workTask = await this.workTasksService.findOne(workTaskId);
      const workTaskWorkGroupId = (workTask as any).workGroup;
      
      // Convert to string if it's an object
      const workTaskWorkGroupIdStr = typeof workTaskWorkGroupId === 'string' 
        ? workTaskWorkGroupId 
        : (workTaskWorkGroupId as any)._id.toString();
      
      if (workTaskWorkGroupIdStr !== workGroupId) {
        throw new HttpException(
          `WorkTask ${workTaskId} does not belong to work group ${workGroupId}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `WorkTask with id ${workTaskId} does not exist or is archived`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Validate attribute values against the subcategory's attribute groups
   * @param attributeValues Attribute values from the DTO
   * @param subCategoryId SubCategory ID
   */
  private async validateAttributeValues(
    attributeValues: { attribute: string; value: string }[],
    subCategoryId: string,
  ): Promise<void> {
    try {
      // Get the subcategory with its attribute groups
      const subCategory = await this.subCategoriesService.findOne(subCategoryId);
      const attributeGroupIds = (subCategory as any).attributeGroups || [];

      // Collect all required attributes
      const requiredAttributes = new Set<string>();
      
      // Get all attributes from the attribute groups
      for (const agId of attributeGroupIds) {
        // Handle different formats of attributeGroup references
        let attributeGroupId;
        if (typeof agId === 'string') {
          attributeGroupId = agId;
        } else if (agId && typeof agId === 'object') {
          // Handle object references with _id property
          attributeGroupId = agId._id ? agId._id.toString() : agId.toString();
        } else {
          attributeGroupId = String(agId);
        }
        
        // Use try-catch to handle any errors with attribute group lookups
        let attributeGroup;
        try {
          attributeGroup = await this.attributeGroupsService.findOne(attributeGroupId);
        } catch (error) {
          console.error(`Error finding attribute group ${attributeGroupId}: ${error.message}`);
          continue; // Skip this attribute group and move to the next one
        }
        
        if (!attributeGroup) {
          console.warn(`Attribute group ${attributeGroupId} not found or archived`);
          continue; // Skip this attribute group and move to the next one
        }
        
        const attributeItems = (attributeGroup as any).attributes || [];
        
        // Add each attribute to the required attributes set
        for (const attrItem of attributeItems) {
          // Handle different attribute reference formats
          let attributeId;
          
          // Check for attributeId property (new schema)
          if (attrItem.attributeId) {
            attributeId = typeof attrItem.attributeId === 'string'
              ? attrItem.attributeId
              : attrItem.attributeId.toString();
          }
          // Check for attribute property (old schema)
          else if (attrItem.attribute) {
            attributeId = typeof attrItem.attribute === 'string'
              ? attrItem.attribute
              : (attrItem.attribute as any)._id?.toString();
          }
          // Check for attributeDetails property (populated data)
          else if (attrItem.attributeDetails && attrItem.attributeDetails._id) {
            attributeId = attrItem.attributeDetails._id.toString();
          }
          // Skip if no valid ID format is found
          else {
            console.error('Attribute item has no recognizable ID field', attrItem);
            continue;
          }
          
          requiredAttributes.add(attributeId);
        }
      }

      // Check if all required attributes are provided
      const providedAttributes = new Set(attributeValues.map(av => av.attribute));
      
      // Find missing attributes
      const missingAttributes = [...requiredAttributes].filter(attr => !providedAttributes.has(attr));
      
      if (missingAttributes.length > 0) {
        throw new HttpException(
          `Missing values for required attributes: ${missingAttributes.join(', ')}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check for extra attributes not required by the subcategory
      const extraAttributes = [...providedAttributes].filter(attr => !requiredAttributes.has(attr));
      
      // Temporarily disabled strict validation to allow extra attributes
      if (extraAttributes.length > 0) {
        console.warn(`Product created with attributes not in subcategory's attribute groups: ${extraAttributes.join(', ')}`);
        // Disabled strict validation
        // throw new HttpException(
        //   `Unexpected attribute values provided for attributes: ${extraAttributes.join(', ')}`,
        //   HttpStatus.BAD_REQUEST,
        // );
      }

      // Validate each attribute value
      for (const av of attributeValues) {
        try {
          const attribute = await this.attributesService.findOne(av.attribute);
          
          // Cast to any to access potential custom properties
          const attributeData = attribute as any;
          
          // Validate based on attribute type
          switch (attribute.type) {
            case AttributeType.TEXT: // Validate text
              // For text with predefined options (like SELECT field)
              if (attributeData.options && Array.isArray(attributeData.options)) {
                // Check if the value is one of the allowed options
                if (!attributeData.options.includes(av.value)) {
                  throw new HttpException(
                    `Invalid value '${av.value}' for attribute ${attribute.name}. ` +
                    `Allowed values are: ${attributeData.options.join(', ')}`,
                    HttpStatus.BAD_REQUEST,
                  );
                }
              }
              break;
              
            case AttributeType.NUMBER: // Validate number
              if (isNaN(Number(av.value))) {
                throw new HttpException(
                  `Invalid number value '${av.value}' for attribute ${attribute.name}. Must be a valid number.`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            case AttributeType.BOOLEAN: // Validate boolean
              if (av.value !== 'true' && av.value !== 'false') {
                throw new HttpException(
                  `Invalid boolean value '${av.value}' for attribute ${attribute.name}. Must be 'true' or 'false'.`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            case AttributeType.DATE: // Validate date
              if (isNaN(Date.parse(av.value))) {
                throw new HttpException(
                  `Invalid date value '${av.value}' for attribute ${attribute.name}. Must be a valid date format.`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            case AttributeType.COLOR: // Validate color
              // Check for hex color code (e.g., #RRGGBB or #RGB)
              const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
              if (!colorRegex.test(av.value)) {
                throw new HttpException(
                  `Invalid color value '${av.value}' for attribute ${attribute.name}. Must be a valid hex color code (e.g., #FF5733).`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            case AttributeType.TEXTAREA: // Same validation as TEXT, can be empty or very long
              // For textarea with predefined options (uncommon but possible)
              if (attributeData.options && Array.isArray(attributeData.options)) {
                if (!attributeData.options.includes(av.value)) {
                  throw new HttpException(
                    `Invalid value '${av.value}' for attribute ${attribute.name}. ` +
                    `Allowed values are: ${attributeData.options.join(', ')}`,
                    HttpStatus.BAD_REQUEST,
                  );
                }
              }
              break;
              
            case AttributeType.EMAIL: // Validate email
              const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
              if (!emailRegex.test(av.value)) {
                throw new HttpException(
                  `Invalid email value '${av.value}' for attribute ${attribute.name}. Must be a valid email address.`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            case AttributeType.URL: // Validate URL
              try {
                new URL(av.value);
              } catch (error) {
                throw new HttpException(
                  `Invalid URL value '${av.value}' for attribute ${attribute.name}. Must be a valid URL.`,
                  HttpStatus.BAD_REQUEST,
                );
              }
              break;
              
            default: // Handle any unknown types gracefully
              console.warn(`No validation defined for attribute type: ${attribute.type}`);
          }
        } catch (error) {
          if (error instanceof HttpException) {
            throw error;
          }
          throw new HttpException(
            `Attribute with id ${av.attribute} does not exist or is archived`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to validate attribute values: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
