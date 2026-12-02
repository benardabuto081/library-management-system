import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
export declare class BooksService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateBookDto): import("@prisma/client").Prisma.Prisma__BookClient<{
        genre: {
            name: string;
            description: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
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
    }, never, import("@prisma/client/runtime/client").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    findAll(q: {
        genreId?: string;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        data: ({
            genre: {
                name: string;
                description: string | null;
                id: string;
                createdAt: Date;
                updatedAt: Date;
            };
        } & {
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
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    findOne(id: string): Promise<{
        genre: {
            name: string;
            description: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
        reviews: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            rating: number;
            comment: string | null;
            bookId: string;
            userId: string;
        }[];
    } & {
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
    }>;
    update(id: string, dto: UpdateBookDto): Promise<{
        genre: {
            name: string;
            description: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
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
    }>;
    remove(id: string): Promise<{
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
    }>;
}
