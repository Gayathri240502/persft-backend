import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Menu, MenuDocument } from './menus.schema';

@Injectable()
export class MenusService {
  constructor(
    @InjectModel(Menu.name) private menuModel: Model<MenuDocument>,
  ) { }

  /**
   * Create a new menu item
   * @param createMenuDto Menu item data
   * @returns The created menu item
   */
  async create(createMenuDto: CreateMenuDto): Promise<Menu> {
    try {
      const newMenu = new this.menuModel(createMenuDto);
      return await newMenu.save();
    } catch (error) {
      throw new HttpException(
        `Failed to create menu item: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all menu items with pagination, sorting, and filtering
   * @param page Page number
   * @param limit Items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order (asc or desc)
   * @param search Search term for name or pathname
   * @returns Menu items with pagination metadata
   */
  async findAll(
    page = 1,
    limit = 10,
    sortField = 'order',
    sortOrder = 'asc',
    search?: string,
  ): Promise<{ menus: Menu[]; total: number; page: number; limit: number }> {
    try {
      const query: any = {};

      // Add search if provided
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { pathname: { $regex: search, $options: 'i' } },
          { roles: { $in: [new RegExp(search, 'i')] } },
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;

      // Execute query with pagination and sorting
      const menus = await this.menuModel
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec();

      // Get total count for pagination
      const total = await this.menuModel.countDocuments(query).exec();

      return {
        menus,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch menu items: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Find all menu items for a specific role, organized as a tree hierarchy
   * @param role Role to filter by
   * @returns Menu items for the specified role, structured as a tree
   */
  async findByRole(role: string): Promise<any[]> {
    try {
      console.log(`[DEBUG] Searching for role: ${role}`);

      // First, let's see what data exists
      const allMenus = await this.menuModel.find().lean().exec();
      console.log(`[DEBUG] Total menus in DB: ${allMenus.length}`);
      console.log(`[DEBUG] Sample menu:`, JSON.stringify(allMenus[0], null, 2));

      // Try the new format (roles array)
      let menus = await this.menuModel
        .find({ roles: { $in: [role] } })
        .sort({ order: 1 })
        .lean()
        .exec();

      console.log(`[DEBUG] Found ${menus.length} menus with roles array format for role: ${role}`);

      // If no results, try old format (backward compatibility)
      if (menus.length === 0) {
        console.log(`[DEBUG] Trying old role field format`);
        menus = await this.menuModel
          .find({ role: role })
          .sort({ order: 1 })
          .lean()
          .exec();

        console.log(`[DEBUG] Found ${menus.length} menus with old role field format`);
      }

      // Return raw menus first to debug
      if (menus.length === 0) {
        console.log(`[DEBUG] No menus found, returning empty array`);
        return [];
      }

      return this.buildMenuTree(menus);
    } catch (error) {
      console.error(`[ERROR] findByRole:`, error);
      throw new HttpException(
        `Failed to fetch menu items by role: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get all menu categories with their subcategories
   * This returns a nested structure for admin views but all menu items are still stored directly in MongoDB
   * @returns Categories with their subcategories
   */
  async getMenusWithCategories(): Promise<{
    categories: any[]; // Categories with subcategories
    total: number; // Total number of menu items
  }> {
    try {
      // Get all menu items
      const allMenuItems = await this.menuModel.find().lean().exec();

      // Get only categories (top-level items with isCategory=true)
      const categories = allMenuItems.filter(item => item.isCategory && !item.parentId);

      // For each category, find its subcategories
      const categoriesWithSubs = categories.map(category => {
        const subcategories = allMenuItems.filter(
          item => item.parentId && item.parentId.toString() === category._id.toString()
        );

        return {
          ...category,
          subcategories: subcategories.sort((a, b) => a.order - b.order)
        };
      });

      // Sort categories by order
      categoriesWithSubs.sort((a, b) => a.order - b.order);

      return {
        categories: categoriesWithSubs,
        total: allMenuItems.length
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch menu categories: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a menu item
   * @param id Menu item ID
   * @param updateMenuDto Updated menu item data
   * @returns The updated menu item
   */
  async update(id: string, updateMenuDto: UpdateMenuDto): Promise<Menu> {
    try {
      const menu = await this.menuModel.findById(id).exec();

      if (!menu) {
        throw new HttpException('Menu item not found', HttpStatus.NOT_FOUND);
      }

      // Update fields if provided
      if (updateMenuDto.name !== undefined) menu.name = updateMenuDto.name;
      if (updateMenuDto.pathname !== undefined) menu.pathname = updateMenuDto.pathname;
      if (updateMenuDto.order !== undefined) menu.order = updateMenuDto.order;
      if (updateMenuDto.image !== undefined) menu.image = updateMenuDto.image;
      if (updateMenuDto.roles !== undefined) menu.roles = updateMenuDto.roles;

      // Save and return updated menu
      return await menu.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update menu item: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Delete a menu item (hard delete)
   * @param id Menu item ID
   * @returns Success message
   */
  async remove(id: string): Promise<{ message: string }> {
    try {
      const result = await this.menuModel.deleteOne({ _id: id }).exec();

      if (result.deletedCount === 0) {
        throw new HttpException('Menu item not found', HttpStatus.NOT_FOUND);
      }

      return { message: 'Menu item deleted successfully' };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete menu item: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Build a hierarchical menu tree from a flat array of menus
   * @param menus Flat array of menu items
   * @returns Hierarchical tree structure
   */
  private buildMenuTree(menus: any[]) {
    const menuMap = new Map<string, any>();
    const tree: any[] = [];

    // Step 1: Create a map of all menus by their MongoDB _id
    menus.forEach(menu => {
      menuMap.set(menu._id.toString(), { ...menu, children: [] });
    });

    // Step 2: Attach children to parents based on parentId
    menus.forEach(menu => {
      if (menu.parentId) {
        const parentId = menu.parentId.toString ? menu.parentId.toString() : menu.parentId;
        const parent = menuMap.get(parentId);
        if (parent) {
          parent.children.push(menuMap.get(menu._id.toString()));
        }
      } else {
        tree.push(menuMap.get(menu._id.toString()));
      }
    });

    // Step 3: Sort children by order
    tree.forEach(parent => {
      if (parent.children && parent.children.length > 0) {
        parent.children.sort((a, b) => a.order - b.order);
      }
    });

    return tree.sort((a, b) => a.order - b.order);
  }
}
