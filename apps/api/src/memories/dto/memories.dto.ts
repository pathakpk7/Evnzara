import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const MODERATION_STATUSES = ['PENDING', 'APPROVED', 'ARCHIVED'] as const;

export class CreateMediaUrlDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  caption?: string;

  @IsString()
  @IsNotEmpty()
  fileUrl!: string;

  @IsString()
  @IsOptional()
  chapterId?: string;
}

export class UpdateMediaModerationDto {
  @IsString()
  @IsIn(MODERATION_STATUSES)
  moderationStatus!: string;
}
