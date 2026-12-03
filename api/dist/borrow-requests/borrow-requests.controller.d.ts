import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
export declare class BorrowRequestsController {
    private readonly service;
    constructor(service: BorrowRequestsService);
    create(req: any, dto: CreateBorrowRequestDto): Promise<{
        book: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            author: string;
            isbn: string;
            publishedYear: number;
            totalCopies: number;
            availableCopies: number;
            genreId: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import("@prisma/client").$Enums.BorrowStatus;
        bookId: string;
        dueDate: Date | null;
        returnDate: Date | null;
        fineAmount: number;
    }>;
    findAll(): import("@prisma/client").Prisma.PrismaPromise<({
        user: {
            email: string;
            name: string;
            id: string;
        };
        book: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            author: string;
            isbn: string;
            publishedYear: number;
            totalCopies: number;
            availableCopies: number;
            genreId: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import("@prisma/client").$Enums.BorrowStatus;
        bookId: string;
        dueDate: Date | null;
        returnDate: Date | null;
        fineAmount: number;
    })[]>;
    updateStatus(id: string, dto: UpdateBorrowRequestDto): Promise<{
        user: {
            email: string;
            name: string;
            id: string;
        };
        book: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            author: string;
            isbn: string;
            publishedYear: number;
            totalCopies: number;
            availableCopies: number;
            genreId: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import("@prisma/client").$Enums.BorrowStatus;
        bookId: string;
        dueDate: Date | null;
        returnDate: Date | null;
        fineAmount: number;
    }>;
}
