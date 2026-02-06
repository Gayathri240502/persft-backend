import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model,Types } from 'mongoose';
import {
  ServiceChargeConfig,
  ServiceChargeConfigDocument,
  ServiceChargeType,
  CalculationMethod,
} from './schemas/service-charge-config.schema';
import {
  CreateServiceChargeDto,
  UpdateServiceChargeDto,
  ServiceChargeQueryDto,
  ReorderServiceChargesDto,
} from './dto';

/**
 * Interface for paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  filters?: Record<string, any>;
}

/**
 * Interface for service charge statistics
 */
export interface ServiceChargeStats {
  totalCharges: number;
  mandatoryCount: number;
  optionalCount: number;
  activeCount: number;
  inactiveCount: number;
  byCalculationMethod: {
    flat_rate: number;
    per_sqft: number;
    percentage: number;
  };
}

@Injectable()
export class ServiceChargesService {
  private readonly logger = new Logger(ServiceChargesService.name);

  constructor(
    @InjectModel(ServiceChargeConfig.name)
    private serviceChargeModel: Model<ServiceChargeConfigDocument>,
  ) {}

  /**
   * Create a new service charge configuration
   */
  async create(createDto: CreateServiceChargeDto): Promise<ServiceChargeConfig> {
    // Check if code already exists
    const existing = await this.serviceChargeModel.findOne({
      code: createDto.code.toUpperCase(),
    });

    if (existing) {
      throw new ConflictException(`Service charge with code '${createDto.code}' already exists`);
    }

    // Validate calculation method specific fields
    this.validateCalculationMethodFields(createDto);

    // Get next display order if not provided
    if (createDto.displayOrder === undefined) {
      const maxOrder = await this.serviceChargeModel
        .findOne({ archive: false })
        .sort({ displayOrder: -1 })
        .select('displayOrder')
        .lean();
      createDto.displayOrder = (maxOrder?.displayOrder ?? -1) + 1;
    }

    const serviceCharge = new this.serviceChargeModel({
      ...createDto,
      code: createDto.code.toUpperCase(),
    });

    const saved = await serviceCharge.save();
    this.logger.log(`Created service charge: ${saved.code} (${saved.type})`);
    return saved;
  }

  /**
   * Find all service charges with filtering and pagination
   */
  async findAll(query: ServiceChargeQueryDto): Promise<PaginatedResponse<ServiceChargeConfig>> {
    const {
      page = 1,
      limit = 10,
      type,
      calculationMethod,
      isActive,
      searchTerm,
      sortField = 'displayOrder',
      sortOrder = 'asc',
      includeArchived = false,
    } = query;

    // Build filter
    const filter: any = {};

    if (!includeArchived) {
      filter.archive = false;
    }

    if (type) {
      filter.type = type;
    }

    if (calculationMethod) {
      filter.calculationMethod = calculationMethod;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive;
    }

    if (searchTerm) {
      filter.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { code: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    // Build sort
    const sort: any = {};
    sort[sortField] = sortOrder === 'asc' ? 1 : -1;

    // Execute query
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.serviceChargeModel.find(filter).sort(sort).skip(skip).limit(limit).lean().exec(),
      this.serviceChargeModel.countDocuments(filter).exec(),
    ]);

    return {
      data: data as ServiceChargeConfig[],
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        type,
        calculationMethod,
        isActive,
        searchTerm,
      },
    };
  }

  /**
   * Find a service charge by ID
   */
  async findOne(id: string): Promise<ServiceChargeConfig> {
    const serviceCharge = await this.serviceChargeModel
      .findOne({ _id: id, archive: false })
      .lean()
      .exec();

    if (!serviceCharge) {
      throw new NotFoundException(`Service charge with ID '${id}' not found`);
    }

    return serviceCharge as ServiceChargeConfig;
  }

  /**
   * Find a service charge by code
   */
  async findByCode(code: string): Promise<ServiceChargeConfig> {
    const serviceCharge = await this.serviceChargeModel
      .findOne({ code: code.toUpperCase(), archive: false })
      .lean()
      .exec();

    if (!serviceCharge) {
      throw new NotFoundException(`Service charge with code '${code}' not found`);
    }

    return serviceCharge as ServiceChargeConfig;
  }

  /**
   * Update a service charge by ID
   */
  async update(id: string, updateDto: UpdateServiceChargeDto): Promise<ServiceChargeConfig> {
    // Validate calculation method specific fields if calculation method is being updated
    if (updateDto.calculationMethod) {
      this.validateCalculationMethodFields({
        calculationMethod: updateDto.calculationMethod,
        perSqftRate: updateDto.perSqftRate,
        percentageBase: updateDto.percentageBase,
      } as CreateServiceChargeDto);
    }

    const updated = await this.serviceChargeModel
      .findOneAndUpdate({ _id: id, archive: false }, updateDto, { new: true })
      .lean()
      .exec();

    if (!updated) {
      throw new NotFoundException(`Service charge with ID '${id}' not found`);
    }

    this.logger.log(`Updated service charge: ${updated.code}`);
    return updated as ServiceChargeConfig;
  }

  /**
   * Toggle active status of a service charge
   */
  async toggleActive(id: string): Promise<ServiceChargeConfig> {
    const serviceCharge = await this.serviceChargeModel.findOne({ _id: id, archive: false });

    if (!serviceCharge) {
      throw new NotFoundException(`Service charge with ID '${id}' not found`);
    }

    serviceCharge.isActive = !serviceCharge.isActive;
    await serviceCharge.save();

    this.logger.log(`Toggled service charge ${serviceCharge.code} active status to ${serviceCharge.isActive}`);
    return serviceCharge.toObject() as ServiceChargeConfig;
  }

  /**
   * Soft delete (archive) a service charge
   */
  async remove(id: string): Promise<ServiceChargeConfig> {
    const deleted = await this.serviceChargeModel
      .findOneAndUpdate({ _id: id, archive: false }, { archive: true }, { new: true })
      .lean()
      .exec();

    if (!deleted) {
      throw new NotFoundException(`Service charge with ID '${id}' not found`);
    }

    this.logger.log(`Archived service charge: ${deleted.code}`);
    return deleted as ServiceChargeConfig;
  }

  /**
   * Reorder service charges
   */
async reorder(reorderDto: ReorderServiceChargesDto): Promise<{ success: boolean; message: string }> {
  const { orderedIds } = reorderDto;

  const bulkOps = orderedIds.map((id, index) => ({
    updateOne: {
      filter: {
        _id: new Types.ObjectId(id),   // ✅ convert string → ObjectId
        archive: false,
      },
      update: {
        $set: { displayOrder: index }, // ✅ proper Mongo update
      },
    },
  }));

  const result = await this.serviceChargeModel.bulkWrite(bulkOps);

  this.logger.log(`Reordered ${result.modifiedCount} service charges`);

  return {
    success: true,
    message: `Successfully reordered ${result.modifiedCount} service charges`,
  };
}


  /**
   * Get all active mandatory charges
   */
  async getActiveMandatoryCharges(): Promise<ServiceChargeConfig[]> {
    return this.serviceChargeModel
      .find({
        type: ServiceChargeType.MANDATORY,
        isActive: true,
        archive: false,
      })
      .sort({ displayOrder: 1 })
      .lean()
      .exec() as Promise<ServiceChargeConfig[]>;
  }

  /**
   * Get all active optional addons
   */
  async getActiveOptionalAddons(): Promise<ServiceChargeConfig[]> {
    return this.serviceChargeModel
      .find({
        type: ServiceChargeType.OPTIONAL,
        isActive: true,
        archive: false,
      })
      .sort({ displayOrder: 1 })
      .lean()
      .exec() as Promise<ServiceChargeConfig[]>;
  }

  /**
   * Get statistics about service charges
   */
  async getStats(): Promise<ServiceChargeStats> {
    const [
      totalCharges,
      mandatoryCount,
      optionalCount,
      activeCount,
      inactiveCount,
      flatRateCount,
      perSqftCount,
      percentageCount,
    ] = await Promise.all([
      this.serviceChargeModel.countDocuments({ archive: false }),
      this.serviceChargeModel.countDocuments({ type: ServiceChargeType.MANDATORY, archive: false }),
      this.serviceChargeModel.countDocuments({ type: ServiceChargeType.OPTIONAL, archive: false }),
      this.serviceChargeModel.countDocuments({ isActive: true, archive: false }),
      this.serviceChargeModel.countDocuments({ isActive: false, archive: false }),
      this.serviceChargeModel.countDocuments({ calculationMethod: CalculationMethod.FLAT_RATE, archive: false }),
      this.serviceChargeModel.countDocuments({ calculationMethod: CalculationMethod.PER_SQFT, archive: false }),
      this.serviceChargeModel.countDocuments({ calculationMethod: CalculationMethod.PERCENTAGE, archive: false }),
    ]);

    return {
      totalCharges,
      mandatoryCount,
      optionalCount,
      activeCount,
      inactiveCount,
      byCalculationMethod: {
        flat_rate: flatRateCount,
        per_sqft: perSqftCount,
        percentage: percentageCount,
      },
    };
  }

  /**
   * Get available charge types
   */
  getChargeTypes(): { value: string; label: string }[] {
    return [
      { value: ServiceChargeType.MANDATORY, label: 'Mandatory' },
      { value: ServiceChargeType.OPTIONAL, label: 'Optional' },
    ];
  }

  /**
   * Get available calculation methods
   */
  getCalculationMethods(): { value: string; label: string; description: string }[] {
    return [
      {
        value: CalculationMethod.FLAT_RATE,
        label: 'Flat Rate',
        description: 'Fixed amount based on BHK type',
      },
      {
        value: CalculationMethod.PER_SQFT,
        label: 'Per Square Foot',
        description: 'Amount calculated per square foot of flat area',
      },
      {
        value: CalculationMethod.PERCENTAGE,
        label: 'Percentage',
        description: 'Percentage of proposal value',
      },
    ];
  }

  /**
   * Get all charge codes (for validation)
   */
  async getAllCodes(): Promise<string[]> {
    const charges = await this.serviceChargeModel
      .find({ archive: false })
      .select('code')
      .lean()
      .exec();

    return charges.map((c) => c.code);
  }

  /**
   * Validate calculation method specific fields
   */
  private validateCalculationMethodFields(dto: Partial<CreateServiceChargeDto>): void {
    if (dto.calculationMethod === CalculationMethod.PER_SQFT) {
      if (dto.perSqftRate === undefined || dto.perSqftRate === null) {
        throw new BadRequestException('perSqftRate is required when calculationMethod is per_sqft');
      }
    }

    if (dto.calculationMethod === CalculationMethod.PERCENTAGE) {
      if (!dto.percentageBase) {
        throw new BadRequestException('percentageBase is required when calculationMethod is percentage');
      }
    }
  }

  /**
   * Seed initial service charges (for development/setup)
   */
  async seedInitialCharges(): Promise<{ created: number; skipped: number }> {
    const initialCharges: CreateServiceChargeDto[] = [
      // Mandatory Charges
      {
        code: 'FLOOR_MAT',
        name: 'Floor Mat',
        type: ServiceChargeType.MANDATORY,
        calculationMethod: CalculationMethod.PER_SQFT,
        pricing: { '2bhk': 0, '3bhk': 0 },
        perSqftRate: 7,
        description: 'Floor protection mat',
        remarks: 'Calculated based on flat area in sqft',
        displayOrder: 1,
      },
      {
        code: 'ELECTRICIAN',
        name: 'Electrician Charges',
        type: ServiceChargeType.MANDATORY,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 30000, '3bhk': 40000 },
        description: 'Professional electrician services',
        displayOrder: 2,
      },
      {
        code: 'PLUMBER',
        name: 'Plumber Charges',
        type: ServiceChargeType.MANDATORY,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 10000, '3bhk': 15000 },
        description: 'Professional plumbing services',
        displayOrder: 3,
      },
      {
        code: 'DEEP_CLEANING',
        name: 'Deep Cleaning Charges',
        type: ServiceChargeType.MANDATORY,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 25000, '3bhk': 35000 },
        description: 'Deep cleaning including regular interval cleaning',
        displayOrder: 4,
      },
      {
        code: 'TRANSPORT_LABOUR',
        name: 'Transport & Labour',
        type: ServiceChargeType.MANDATORY,
        calculationMethod: CalculationMethod.PERCENTAGE,
        pricing: { '2bhk': 4, '3bhk': 4 },
        percentageBase: 'proposal_value',
        description: 'Transportation and labour charges',
        remarks: '4% of proposal value',
        displayOrder: 5,
      },
      // Optional Addons
      {
        code: 'WASHROOM_ACCESSORIES',
        name: 'Washroom Accessories',
        type: ServiceChargeType.OPTIONAL,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 11238, '3bhk': 16857 },
        description: 'Towel Rod, Tissue Holder, Soap Dispenser & Tumbler Holder set per bathroom',
        displayOrder: 10,
      },
      {
        code: 'FANS',
        name: 'Fans',
        type: ServiceChargeType.OPTIONAL,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 28000, '3bhk': 34500 },
        description: '5 Ceiling Fans & 2 Exhaust fans for 2BHK, 6 Ceiling Fans & 3 Exhaust Fans for 3BHK',
        remarks: 'Standard installation, excludes additional cabling',
        displayOrder: 11,
      },
      {
        code: 'GEYSERS',
        name: 'Geysers - 15 Ltrs',
        type: ServiceChargeType.OPTIONAL,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 20900, '3bhk': 31350 },
        description: '2 Geysers for 2BHK, 3 Geysers for 3BHK',
        remarks: 'Standard installation, excludes additional electrical cabling',
        displayOrder: 12,
      },
      {
        code: 'AUTOMATION_ESSENTIALS',
        name: 'Automation - Essentials',
        type: ServiceChargeType.OPTIONAL,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 46605, '3bhk': 62281 },
        description: '25 Circuits with 5M On/Off control for 2BHK, 32 Circuits for 3BHK',
        remarks: 'Only lighting covered',
        displayOrder: 13,
      },
      {
        code: 'AUTOMATION_MODERATE',
        name: 'Automation - Moderate',
        type: ServiceChargeType.OPTIONAL,
        calculationMethod: CalculationMethod.FLAT_RATE,
        pricing: { '2bhk': 70874, '3bhk': 93177 },
        description: 'Covers lighting, fans & others',
        remarks: 'Premium budget option',
        displayOrder: 14,
      },
    ];

    let created = 0;
    let skipped = 0;

    for (const charge of initialCharges) {
      try {
        const existing = await this.serviceChargeModel.findOne({ code: charge.code });
        if (existing) {
          skipped++;
          continue;
        }
        await this.create(charge);
        created++;
      } catch (error) {
        this.logger.warn(`Failed to seed charge ${charge.code}: ${error.message}`);
        skipped++;
      }
    }

    this.logger.log(`Seeded service charges: ${created} created, ${skipped} skipped`);
    return { created, skipped };
  }
}
