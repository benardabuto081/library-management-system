import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateBookDto {
  @IsString() @IsNotEmpty() title: string;
  @IsString() @IsNotEmpty() author: string;
  @IsString() @IsNotEmpty() isbn: string;
  @IsInt() @Min(1000) @IsOptional() publishedYear?: number;
  @IsInt() @Min(1) totalCopies: number;
  @IsInt() @Min(0) @IsOptional() availableCopies?: number;
  @IsUUID() @IsNotEmpty() genreId: string;
}
