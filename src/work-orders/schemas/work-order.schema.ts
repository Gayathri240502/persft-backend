import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type WorkOrderDocument = WorkOrder & Document;

export enum WorkOrderStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ExecutionStatus {
  PENDING = 'pending',
  STARTED = 'started',
  INPROGRESS = 'inprogress',
  DELAYED = 'delayed',
  COMPLETED = 'completed',
}

export enum PoStatus {
  NOT_GENERATED = 'not_generated',
  PENDING = 'pending',
  ISSUED = 'issued',
  RECEIVED = 'received',
}

export interface UnmatchedItem {
  obsBrandGoodId: string;
  reason: 'product_not_found' | 'invalid_work_references' | 'missing_coohom_id';
  itemData: any;
}

export interface ProductAssignmentHistory {
  action: 'assigned' | 'unassigned';
  merchantId: string;
  merchantName: string;
  assignedBy: string; // admin keycloakId
  assignedByName: string;
  timestamp: Date;
  notes?: string;
}

export interface POData {
  poNumber: string;
  generatedBy: string; // service that generated PO
  generatedAt: Date;
  items: any[]; // PO line items
  totalAmount: number;
  merchantDetails: {
    businessName: string;
    address: string;
    contactInfo: string;
  };
  workOrderDetails: {
    workOrderId: string;
    customerName: string;
    projectName?: string;
  };
}

export interface MatchedProduct {
  obsBrandGoodId: string;
  coohomId: string;
  productId: string;
  productName: string;
  workGroupId: string;
  workGroupName: string;
  workTaskId: string;
  workTaskName: string;
  targetDays: number;
  bufferDays: number;
  poDays: number;
  
  // Merchant Assignment Fields
  assignedMerchantId?: string;
  assignedAt?: Date;
  assignedByName?: string;
  poStatus?: PoStatus;
  poData?: any;
  // Assignment history
  assignmentHistory: ProductAssignmentHistory[];
}

export interface WorksSnapshot {
  worksId: string;
  worksName: string;
  capturedAt: Date;
}

export interface WorkExecutionPlan {
  type: 'workGroup' | 'workTask';
  id: string;
  name: string;
  order: number;
  parentWorkGroupId?: string;
  
  // Separate name fields for easier display
  workGroupName?: string;
  workTaskName?: string;
  
  // Timeline
  scheduledStartDate: Date;
  scheduledEndDate: Date;
  actualStartDate?: Date;
  actualEndDate?: Date;
  
  // Duration (for workTasks only)
  targetDays?: number;
  bufferDays?: number;
  totalDays?: number;
  
  // PO Tracking (for workTasks only)
  poDays?: number;
  scheduledPoDate?: Date;
  actualPoDate?: Date;
  poStatus?: PoStatus;
  
  // Status
  status: ExecutionStatus;
  progress: number;
  
  // Products (for workTasks only)
  applicableProducts?: string[];
  productCount?: number;
}



@Schema({
  timestamps: true,
  collection: 'work_orders',
})
export class WorkOrder {
  @Prop({ required: true, unique: true })
  workOrderId: string;

  @Prop({ required: true })
  designOrderId: string;

  @Prop({ required: true })
  customerId: string;

  @Prop({ type: String, enum: WorkOrderStatus, default: WorkOrderStatus.PENDING })
  status: WorkOrderStatus;

  @Prop({ required: true })
  currentPhase: string;

  @Prop({ type: Number, default: 0, min: 0, max: 100 })
  overallProgress: number;

  // Timeline
  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  estimatedCompletionDate: Date;

  @Prop()
  actualCompletionDate?: Date;

  // Execution Plan
  @Prop({ type: [Object], default: [] })
  executionPlan: WorkExecutionPlan[];

  // Tracking
  @Prop({ type: [Object], default: [] })
  unmatchedItems: UnmatchedItem[];

  @Prop({ type: [Object], default: [] })
  matchedProducts: MatchedProduct[];

  // Works snapshot for audit trail
  @Prop({ type: Object, required: true })
  worksSnapshot: WorksSnapshot;

  @Prop({ default: false })
  isArchived: boolean;
}

export const WorkOrderSchema = SchemaFactory.createForClass(WorkOrder);
