import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { Role, type User } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { conflict, unauthorized } from '../utils/errors.js';
import { type LoginInput, type RegisterInput } from '../validators/auth.validator.js';

export type PublicUser = {
  id: string;
  email: string | null;
  nickname: string | null;
  role: Role;
};

const toPublicUser = (user: User): PublicUser => ({
  id: user.id,
  email: user.email,
  nickname: user.nickname,
  role: user.role
});

const signAccessToken = (user: PublicUser) => {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };

  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    ...options,
    subject: user.id
  });
};

const isEmailIdentifier = (identifier: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findFirst({
      where: {
        nickname: {
          equals: input.nickname,
          mode: 'insensitive'
        }
      }
    });

    if (existing) {
      throw conflict('NICKNAME_EXISTS', 'Nickname is already used');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        nickname: input.nickname,
        email: null,
        passwordHash,
        role: Role.USER
      }
    });

    return { user: toPublicUser(user) };
  },

  async login(input: LoginInput) {
    const identifier = input.identifier.trim();
    const isEmail = isEmailIdentifier(identifier);
    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: identifier.toLowerCase() }
        : {
            nickname: {
              equals: identifier,
              mode: 'insensitive'
            }
          }
    });

    if (!user) {
      throw unauthorized('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);

    if (!passwordMatches) {
      throw unauthorized('Invalid credentials');
    }

    const publicUser = toPublicUser(user);

    return {
      accessToken: signAccessToken(publicUser),
      user: publicUser,
      redirectTo: publicUser.role === Role.ADMIN ? '/admin' : '/'
    };
  },

  toPublicUser
};
