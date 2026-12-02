# Library Management System

Full-stack Library Management System built with NestJS, Prisma 7, PostgreSQL (Neon), and React.

## Setup & Database Commands

    cd api
    cp .env.example .env   # Fill in your Neon DATABASE_URL
    npm install
    npx prisma generate
    npx prisma migrate deploy
    npx prisma db seed
    npm run start:dev

## Schema Decisions

### Why Book References Genre via Foreign Key (genreId) Instead of Embedding It

1. Single Source of Truth & Update Consistency: Storing genres in a dedicated Genre table and referencing them via Book.genreId (@relation) ensures that genre metadata (such as name or description) is stored once. Renaming or updating a genre updates every associated book automatically without risking stale or misspelled duplicate strings across book records.
2. Referential Integrity & Safe Catalog Filtering: Enforcing a foreign key constraint (genreId -> Genre.id) guarantees that no book can be assigned to a non-existent or arbitrary genre string, making genre-based filtering, counts, and catalog navigation reliable.
3. Eliminating Redundancy (Normalization): Embedding full genre objects or repeating descriptions on every Book row duplicates data across thousands of titles. Normalizing Genre into its own relation keeps the Book table compact and cleanly models a one-to-many relationship (1 Genre -> Many Books).

### Modeling in Prisma vs. a Document Database

In a document database (such as MongoDB), related data like a book's genre or reviews is often embedded directly inside the parent document for single-read convenience, shifting schema validation and referential integrity checks into application code. Modeling in Prisma with PostgreSQL flips that default: relationships are normalized across tables (User, Genre, Book, Review), foreign keys and unique constraints (@@unique([bookId, userId]) on Review) are enforced at the database engine level, and Prisma generates end-to-end TypeScript types directly from schema.prisma.
