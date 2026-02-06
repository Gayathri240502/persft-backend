import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BudgetCategory, BudgetCategoryDocument } from './budget-categories.schema';
import { CreateBudgetCategoryDto } from './dto/create-budget-category.dto';
import { UpdateBudgetCategoryDto } from './dto/update-budget-category.dto';

@Injectable()
export class BudgetCategoriesService {
  constructor(
    @InjectModel(BudgetCategory.name) private budgetCategoryModel: Model<BudgetCategoryDocument>,
  ) {}

  async create(createBudgetCategoryDto: CreateBudgetCategoryDto): Promise<BudgetCategory> {
    const createdBudgetCategory = new this.budgetCategoryModel(createBudgetCategoryDto);
    return createdBudgetCategory.save();
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
  ): Promise<{ data: BudgetCategory[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit;
    const sortOptions: any = {};
    sortOptions[sortField] = sortOrder === 'asc' ? 1 : -1;

    // Build search query
    const searchQuery: any = { archive: false };
    if (searchTerm) {
      searchQuery.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.budgetCategoryModel
        .find(searchQuery)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.budgetCategoryModel.countDocuments(searchQuery).exec(),
    ]);

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findOne(id: string): Promise<BudgetCategory> {
    const budgetCategory = await this.budgetCategoryModel.findOne({ _id: id, archive: false }).exec();
    if (!budgetCategory) {
      throw new NotFoundException(`Budget category with ID ${id} not found`);
    }
    return budgetCategory;
  }

  async update(id: string, updateBudgetCategoryDto: UpdateBudgetCategoryDto): Promise<BudgetCategory> {
    const updatedBudgetCategory = await this.budgetCategoryModel
      .findOneAndUpdate(
        { _id: id, archive: false },
        updateBudgetCategoryDto,
        { new: true }
      )
      .exec();

    if (!updatedBudgetCategory) {
      throw new NotFoundException(`Budget category with ID ${id} not found`);
    }

    return updatedBudgetCategory;
  }

  async remove(id: string): Promise<BudgetCategory> {
    const deletedBudgetCategory = await this.budgetCategoryModel
      .findOneAndUpdate(
        { _id: id, archive: false },
        { archive: true },
        { new: true }
      )
      .exec();

    if (!deletedBudgetCategory) {
      throw new NotFoundException(`Budget category with ID ${id} not found`);
    }

    return deletedBudgetCategory;
  }
}
