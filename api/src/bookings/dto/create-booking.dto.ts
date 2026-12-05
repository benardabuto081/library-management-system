import { IsString, IsUUID, Matches, Validate, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { isRealDate, TIME_PATTERN } from '../booking-time';

@ValidatorConstraint({ name: 'realDate', async: false })
class RealDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return typeof value === 'string' && isRealDate(value);
  }
  defaultMessage() {
    return 'date must be a real calendar date in YYYY-MM-DD format';
  }
}

export class CreateBookingDto {
  @IsUUID()
  spaceId: string;

  @IsString()
  @Validate(RealDateConstraint)
  date: string;

  @IsString()
  @Matches(TIME_PATTERN, { message: 'startTime must be 24-hour HH:MM, for example 09:00' })
  startTime: string;

  @IsString()
  @Matches(TIME_PATTERN, { message: 'endTime must be 24-hour HH:MM, for example 17:30' })
  endTime: string;
}
