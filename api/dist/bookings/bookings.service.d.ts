import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(userId: string, dto: CreateBookingDto): Promise<{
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
    listSpaces(): import("@prisma/client").Prisma.PrismaPromise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        capacity: number;
    }[]>;
}
