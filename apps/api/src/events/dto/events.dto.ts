import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export const EVENT_CATEGORIES = [
  'WEDDING',
  'CORPORATE',
  'COLLEGE_FEST',
  'CONFERENCE',
  'CONCERT',
  'BIRTHDAY',
  'EXHIBITION',
  'WORKSHOP',
  'PRIVATE',
  'FESTIVAL',
  'LAUNCH',
  'OTHER',
] as const;

export const EVENT_STATUSES = [
  'LEAD_RECEIVED',
  'REQUIREMENT_GATHERING',
  'PROPOSAL_PREPARATION',
  'PROPOSAL_APPROVED',
  'DRAFT',
  'PLANNING',
  'PREPARATION',
  'LIVE',
  'COMPLETED',
  'ARCHIVED',
] as const;

export const TASK_STATUSES = [
  'BACKLOG',
  'TODO',
  'IN_PROGRESS',
  'UNDER_REVIEW',
  'DONE',
  'BLOCKED',
] as const;

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  clientId?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_CATEGORIES)
  category?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  venue!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  targetBudget?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  expectedRevenue?: number;

  @IsString()
  @IsOptional()
  eventManagerName?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsString()
  @IsOptional()
  accessCode?: string;
}

export class UpdateEventDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  clientId?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_CATEGORIES)
  category?: string;

  @IsString()
  @IsOptional()
  @IsIn(EVENT_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  venue?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  targetBudget?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  expectedRevenue?: number;

  @IsString()
  @IsOptional()
  eventManagerName?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsString()
  @IsOptional()
  accessCode?: string;
}

export class CreateChapterDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsString()
  @IsOptional()
  leadName?: string;

  @IsDateString()
  startTime!: string;

  @IsDateString()
  endTime!: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;
}

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  chapterId?: string;

  @IsString()
  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  @IsIn(TASK_PRIORITIES)
  priority?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  assigneeName?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;
}

export class UpdateTaskDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: string;

  @IsString()
  @IsOptional()
  @IsIn(TASK_PRIORITIES)
  priority?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  assigneeName?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;
}

export class CreateTaskCommentDto {
  @IsString()
  @IsNotEmpty()
  body!: string;
}

export class CreateRunOfShowDto {
  @IsString()
  @IsNotEmpty()
  activity!: string;

  @IsString()
  @IsNotEmpty()
  responsiblePerson!: string;

  @IsString()
  @IsNotEmpty()
  scheduledTime!: string;

  @IsString()
  @IsOptional()
  escalationContact?: string;
}

export class UpdateRunOfShowDto {
  @IsString()
  @IsOptional()
  @IsIn(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'DELAYED', 'BLOCKED'])
  status?: string;

  @IsString()
  @IsOptional()
  actualCompletionTime?: string;
}

export class CreateEventDocumentDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsIn(['CONTRACT', 'PROPOSAL', 'FLOOR_PLAN', 'INVOICE', 'PERMIT', 'BRIEF'])
  docType!: string;

  @IsString()
  @IsNotEmpty()
  fileUrl!: string;
}

export class AddEventMemberDto {
  @IsString()
  @IsNotEmpty()
  memberName!: string;

  @IsString()
  @IsOptional()
  memberEmail?: string;

  @IsString()
  @IsIn(['LEAD_PLANNER', 'COORDINATOR', 'FINANCE', 'VOLUNTEER', 'VIEWER'])
  role!: string;
}

export class CreateAnnouncementDto {
  @IsString()
  @IsNotEmpty()
  message!: string;

  @IsBoolean()
  @IsOptional()
  isPinned?: boolean;
}
