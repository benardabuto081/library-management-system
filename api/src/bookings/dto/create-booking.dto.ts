import { IsDateString, IsString, IsUUID } from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  spaceId: string;

  @IsDateString()
  date: string;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;
}
