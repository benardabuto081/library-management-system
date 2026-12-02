import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class UpdateBookDto {
  @IsString() @IsNotEmpty() @IsOptional() title?: string;
  @IsString() @IsNotEmpty() @IsOptional() author?: string;
  @IsString() @IsNotEmpty() @IsOptional() isbn?: string;
  @IsInt() @Min(1000) @IsOptional() publishedYear?: number;
  @IsInt() @Min(1) @IsOptional() totalCopies?: number;
  @IsInt() @Min(0) @IsOptional() availableCopies?: number;
  @IsUUID() @IsOptional() genreId?: string;
}
