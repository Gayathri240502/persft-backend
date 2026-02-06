import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ServiceChargeConfigDocument = Document & ServiceChargeConfig;

/**
 * Enum for service charge types
 */
export enum ServiceChargeType {
  MANDATORY = 'mandatory',
  OPTIONAL = 'optional',
}

/**
 * Enum for calculation methods
 */
export enum CalculationMethod {
  FLAT_RATE = 'flat_rate',
  PER_SQFT = 'per_sqft',
  PERCENTAGE = 'percentage',
}

/**
 * Enum for BHK types
 */
export enum BhkType {
  TWO_BHK = '2bhk',
  THREE_BHK = '3bhk',
}

/**
 * Interface for BHK-based pricing
 */
export interface BhkPricing {
  '2bhk': number;
  '3bhk': number;
}

/**
 * ServiceChargeConfig Schema
 * Stores configuration for mandatory charges and optional addons
 * Admin can create, update, delete these configurations
 * Prices are applied based on BHK type of the customer's flat
 */
@Schema({ timestamps: true, collection: 'service_charge_configs' })
export class ServiceChargeConfig {
  /**
   * Unique code identifier for the charge
   * Examples: 'FLOOR_MAT', 'ELECTRICIAN', 'WASHROOM_ACCESSORIES'
   */
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  code: string;

  /**
   * Display name for the charge
   * Examples: 'Floor Mat', 'Electrician Charges'
   */
  @Prop({ required: true, trim: true })
  name: string;

  /**
   * Type of charge - mandatory (auto-applied) or optional (user selectable)
   */
  @Prop({ required: true, enum: ServiceChargeType })
  type: ServiceChargeType;

  /**
   * How the charge amount is calculated
   * - flat_rate: Fixed amount based on BHK type
   * - per_sqft: Amount per square foot of flat area
   * - percentage: Percentage of proposal value
   */
  @Prop({ required: true, enum: CalculationMethod })
  calculationMethod: CalculationMethod;

  /**
   * Pricing based on BHK type
   * For flat_rate: actual amounts in INR
   * For per_sqft: this is ignored, use perSqftRate instead
   * For percentage: percentage values (e.g., 4 for 4%)
   */
  @Prop({ type: Object, required: true })
  pricing: BhkPricing;

  /**
   * Rate per square foot (only for per_sqft calculation method)
   * Example: 7 for ₹7 per sqft
   */
  @Prop({ type: Number })
  perSqftRate?: number;

  /**
   * Base for percentage calculation (only for percentage calculation method)
   * Currently only 'proposal_value' is supported
   */
  @Prop({ type: String })
  percentageBase?: 'proposal_value';

  /**
   * Description of the charge shown to customers
   */
  @Prop({ required: true, trim: true })
  description: string;

  /**
   * Additional remarks or notes (shown to customers)
   */
  @Prop({ trim: true })
  remarks?: string;

  /**
   * Whether this charge is currently active
   * Inactive charges are not shown to customers
   */
  @Prop({ default: true })
  isActive: boolean;

  /**
   * Display order for sorting in UI
   * Lower numbers appear first
   */
  @Prop({ default: 0 })
  displayOrder: number;

  /**
   * Soft delete flag
   */
  @Prop({ default: false })
  archive: boolean;
}

export const ServiceChargeConfigSchema = SchemaFactory.createForClass(ServiceChargeConfig);

// Create indexes for common queries
ServiceChargeConfigSchema.index({ code: 1 }, { unique: true });
ServiceChargeConfigSchema.index({ type: 1, isActive: 1, archive: 1 });
ServiceChargeConfigSchema.index({ displayOrder: 1 });
