import { PrismaClient } from '@prisma/client';

// Dung chung mot PrismaClient cho toan backend de tranh tao qua nhieu ket noi DB.
export const prisma = new PrismaClient();
