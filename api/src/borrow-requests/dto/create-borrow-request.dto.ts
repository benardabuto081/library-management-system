import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateBorrowRequestDto {
  @IsUUID()
  bookId: string;

  @IsOptional()
  @IsString()
  dueDate?: string;
}
