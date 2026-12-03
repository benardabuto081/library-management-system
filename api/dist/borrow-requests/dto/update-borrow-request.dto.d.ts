import { BorrowStatus } from '@prisma/client';
export declare class UpdateBorrowRequestDto {
    status: BorrowStatus;
    ratePerDay?: number;
}
