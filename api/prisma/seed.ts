import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaNeon } from '@prisma/adapter-neon';
import { neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import 'dotenv/config';

neonConfig.webSocketConstructor = ws;

const adapter = new PrismaNeon({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding library database...');

  const genreData = [
    { name: 'Software Engineering', description: 'System design, clean code, architecture, and best practices.' },
    { name: 'Artificial Intelligence & ML', description: 'Machine learning, deep learning, NLP, and intelligent systems.' },
    { name: 'African Literature', description: 'Classic and contemporary fiction and non-fiction from Africa.' },
    { name: 'Science Fiction', description: 'Speculative futures, space exploration, and hard sci-fi.' },
    { name: 'History & Economics', description: 'Global economic development, history, and policy.' },
  ];

  const genres: Record<string, string> = {};
  for (const g of genreData) {
    const created = await prisma.genre.upsert({
      where: { name: g.name },
      update: { description: g.description },
      create: g,
    });
    genres[g.name] = created.id;
  }

  await prisma.user.upsert({
    where: { email: 'librarian@library.org' },
    update: { password: await bcrypt.hash('Librarian123!', 10) },
    create: { email: 'librarian@library.org', password: await bcrypt.hash('Librarian123!', 10), name: 'Amina Odhiambo', role: Role.LIBRARIAN },
  });

  const patron = await prisma.user.upsert({
    where: { email: 'patron@library.org' },
    update: { password: await bcrypt.hash('Patron123!', 10) },
    create: { email: 'patron@library.org', password: await bcrypt.hash('Patron123!', 10), name: 'Bernard Abuto', role: Role.PATRON },
  });

  const booksData = [
    { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', isbn: '978-1449373320', publishedYear: 2017, totalCopies: 5, availableCopies: 5, genreId: genres['Software Engineering'] },
    { title: 'Clean Architecture', author: 'Robert C. Martin', isbn: '978-0134494166', publishedYear: 2017, totalCopies: 4, availableCopies: 4, genreId: genres['Software Engineering'] },
    { title: 'The Pragmatic Programmer', author: 'Andrew Hunt & David Thomas', isbn: '978-0135957059', publishedYear: 2019, totalCopies: 6, availableCopies: 5, genreId: genres['Software Engineering'] },
    { title: 'Refactoring', author: 'Martin Fowler', isbn: '978-0134757599', publishedYear: 2018, totalCopies: 3, availableCopies: 3, genreId: genres['Software Engineering'] },
    { title: 'Deep Learning', author: 'Ian Goodfellow, Yoshua Bengio & Aaron Courville', isbn: '978-0262035613', publishedYear: 2016, totalCopies: 4, availableCopies: 3, genreId: genres['Artificial Intelligence & ML'] },
    { title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', author: 'Aurélien Géron', isbn: '978-1098125974', publishedYear: 2022, totalCopies: 5, availableCopies: 5, genreId: genres['Artificial Intelligence & ML'] },
    { title: 'Speech and Language Processing', author: 'Daniel Jurafsky & James H. Martin', isbn: '978-0131873216', publishedYear: 2023, totalCopies: 3, availableCopies: 3, genreId: genres['Artificial Intelligence & ML'] },
    { title: 'Things Fall Apart', author: 'Chinua Achebe', isbn: '978-0385474542', publishedYear: 1958, totalCopies: 8, availableCopies: 7, genreId: genres['African Literature'] },
    { title: 'A Grain of Wheat', author: 'Ngũgĩ wa Thiong’o', isbn: '978-0143106760', publishedYear: 1967, totalCopies: 6, availableCopies: 6, genreId: genres['African Literature'] },
    { title: 'Half of a Yellow Sun', author: 'Chimamanda Ngozi Adichie', isbn: '978-1400095209', publishedYear: 2006, totalCopies: 5, availableCopies: 4, genreId: genres['African Literature'] },
    { title: 'The River and the Source', author: 'Margaret A. Ogola', isbn: '978-9966882059', publishedYear: 1994, totalCopies: 7, availableCopies: 7, genreId: genres['African Literature'] },
    { title: 'Dune', author: 'Frank Herbert', isbn: '978-0441172719', publishedYear: 1965, totalCopies: 5, availableCopies: 4, genreId: genres['Science Fiction'] },
    { title: 'Project Hail Mary', author: 'Andy Weir', isbn: '978-0593135204', publishedYear: 2021, totalCopies: 4, availableCopies: 4, genreId: genres['Science Fiction'] },
    { title: 'The Three-Body Problem', author: 'Cixin Liu', isbn: '978-0765382030', publishedYear: 2008, totalCopies: 4, availableCopies: 3, genreId: genres['Science Fiction'] },
    { title: 'Why Nations Fail', author: 'Daron Acemoglu & James A. Robinson', isbn: '978-0307719225', publishedYear: 2012, totalCopies: 5, availableCopies: 5, genreId: genres['History & Economics'] },
    { title: 'The Wealth of Nations', author: 'Adam Smith', isbn: '978-0553585971', publishedYear: 1776, totalCopies: 3, availableCopies: 3, genreId: genres['History & Economics'] },
  ];

  for (const book of booksData) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
  }

  const sampleBook = await prisma.book.findUnique({ where: { isbn: '978-1449373320' } });
  if (sampleBook) {
    await prisma.review.upsert({
      where: { bookId_userId: { bookId: sampleBook.id, userId: patron.id } },
      update: {},
      create: { bookId: sampleBook.id, userId: patron.id, rating: 5, comment: 'Essential reading for understanding distributed databases.' },
    });
  }

  for (const sp of [{ name: 'Quiet Study Pod A', capacity: 2 }, { name: 'Quiet Study Pod B', capacity: 2 }, { name: 'Collaborative Room 101', capacity: 6 }, { name: 'Digital Media Lab', capacity: 8 }]) { await prisma.space.upsert({ where: { name: sp.name }, update: {}, create: sp }); }
  console.log('Seed completed: 5 genres, 16 books, 2 users, 4 spaces, and 1 review.');
}

main()
  .catch((e) => { console.error('Error seeding database:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
