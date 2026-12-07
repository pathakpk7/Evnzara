import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export const AI_MODES = ['PLAN', 'TASKS', 'BUDGET', 'INVITE_COPY'] as const;

export class AiAssistDto {
  @IsString()
  @IsNotEmpty()
  prompt!: string;

  @IsString()
  @IsIn(AI_MODES)
  mode!: string;
}

export class ApplyAiSessionDto {
  @IsString()
  @IsNotEmpty()
  sessionId!: string;
}

export class OrgAiQueryDto {
  @IsString()
  @IsNotEmpty()
  question!: string;
}
