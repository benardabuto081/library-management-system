import { IsUUID } from 'class-validator';

export class AddToReadingListDto {
  @IsUUID()
  bookId: string;
}
