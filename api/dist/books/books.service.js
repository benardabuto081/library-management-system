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
exports.BooksService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let BooksService = class BooksService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    create(dto) {
        return this.prisma.book.create({
            data: { ...dto, publishedYear: dto.publishedYear ?? new Date().getFullYear(), availableCopies: dto.availableCopies ?? dto.totalCopies },
            include: { genre: true },
        });
    }
    async findAll(q) {
        const page = Number(q.page) || 1, limit = Number(q.limit) || 10, where = {};
        if (q.genreId)
            where.genreId = q.genreId;
        if (q.search)
            where.OR = [{ title: { contains: q.search, mode: 'insensitive' } }, { author: { contains: q.search, mode: 'insensitive' } }];
        const [data, total] = await Promise.all([
            this.prisma.book.findMany({ where, skip: (page - 1) * limit, take: limit, include: { genre: true }, orderBy: { title: 'asc' } }),
            this.prisma.book.count({ where }),
        ]);
        return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }
    async findOne(id) { const b = await this.prisma.book.findUnique({ where: { id }, include: { genre: true, reviews: true } }); if (!b)
        throw new common_1.NotFoundException('Book not found'); return b; }
    async update(id, dto) { await this.findOne(id); return this.prisma.book.update({ where: { id }, data: dto, include: { genre: true } }); }
    async remove(id) { await this.findOne(id); return this.prisma.book.delete({ where: { id } }); }
};
exports.BooksService = BooksService;
exports.BooksService = BooksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], BooksService);
//# sourceMappingURL=books.service.js.map