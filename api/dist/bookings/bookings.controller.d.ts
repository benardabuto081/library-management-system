import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsController {
    private readonly service;
    constructor(service: BookingsService);
    listSpaces(): import("@prisma/client").Prisma.PrismaPromise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        capacity: number;
    }[]>;
    create(req: any, dto: CreateBookingDto): Promise<{
        user: {
            email: string;
            name: string;
            id: string;
        };
        space: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            capacity: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        spaceId: string;
        date: Date;
        startTime: string;
        endTime: string;
        userId: string;
        status: import("@prisma/client").$Enums.BookingStatus;
    }>;
    findAll(): import("@prisma/client").Prisma.PrismaPromise<({
        user: {
            email: string;
            name: string;
            id: string;
        };
        space: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            capacity: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        spaceId: string;
        date: Date;
        startTime: string;
        endTime: string;
        userId: string;
        status: import("@prisma/client").$Enums.BookingStatus;
    })[]>;
}
