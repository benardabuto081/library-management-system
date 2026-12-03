"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BorrowRequestsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const fine_calculator_1 = require("./fine-calculator");
let BorrowRequestsService = class BorrowRequestsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(userId, dto) {
        const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
        if (!book)
            throw new common_1.NotFoundException('Book not found');
        if (book.availableCopies < 1)
            throw new common_1.BadRequestException('No copies available');
        const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(Date.now() + 14 * 86400000);
        return this.prisma.borrowRequest.create({
            data: { userId, bookId: dto.bookId, dueDate },
            include: { book: true },
        });
    }
    findAll() {
        return this.prisma.borrowRequest.findMany({
            include: { user: { select: { id: true, name: true, email: true } }, book: true },
            orderBy: { createdAt: 'desc' },
        });
    }
    async updateStatus(id, dto) {
        const existing = await this.prisma.borrowRequest.findUnique({ where: { id } });
        if (!existing)
            throw new common_1.NotFoundException('Borrow request not found');
        const returnDate = dto.status === client_1.BorrowStatus.RETURNED ? new Date() : existing.returnDate;
        const fineAmount = dto.status === client_1.BorrowStatus.RETURNED && existing.dueDate && returnDate
            ? (0, fine_calculator_1.calculateFine)(existing.dueDate, returnDate, dto.ratePerDay ?? 1.5)
            : existing.fineAmount;
        if (dto.status === client_1.BorrowStatus.APPROVED && existing.status !== client_1.BorrowStatus.APPROVED) {
            await this.prisma.book.update({ where: { id: existing.bookId }, data: { availableCopies: { decrement: 1 } } });
        }
        if (dto.status === client_1.BorrowStatus.RETURNED && existing.status === client_1.BorrowStatus.APPROVED) {
            await this.prisma.book.update({ where: { id: existing.bookId }, data: { availableCopies: { increment: 1 } } });
        }
        return this.prisma.borrowRequest.update({
            where: { id },
            data: { status: dto.status, returnDate, fineAmount },
            include: { user: { select: { id: true, name: true, email: true } }, book: true },
        });
    }
};
exports.BorrowRequestsService = BorrowRequestsService;
exports.BorrowRequestsService = BorrowRequestsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], BorrowRequestsService);
//# sourceMappingURL=borrow-requests.service.js.map