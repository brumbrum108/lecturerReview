# Backend Requirements Cho Auth, Role Va Quan Ly Truong

## 1. Tong Quan

Tai lieu nay mo ta yeu cau backend cho phan hien tai cua he thong review giang vien:

- Dang ky tai khoan biet danh cho nguoi dung.
- Dang nhap bang mot API chung cho `USER` va `ADMIN`.
- Phan quyen theo 2 role: `USER` va `ADMIN`.
- Tra cuu danh sach truong hoc cho public/user/admin.
- Them, sua, xoa truong hoc chi danh cho admin.
- Luu tru du lieu bang PostgreSQL chay trong Docker.

Chua lam cac chuc nang giang vien, danh gia, yeu thich, so sanh, bao cao thong ke.

## 2. Cong Nghe De Xuat

- Runtime: Node.js
- Framework: Express
- Language: TypeScript
- ORM: Prisma
- Database: PostgreSQL
- Database runtime: Docker Compose
- Auth: JWT access token
- Password: hash bang bcrypt hoac argon2
- Validation: Zod hoac Joi

## 3. Role Va Dieu Huong FE

He thong co 2 role:

| Role | Mo ta | Quyen |
| --- | --- | --- |
| `USER` | Tai khoan biet danh cua nguoi dung | Tra cuu/xem danh sach truong |
| `ADMIN` | Tai khoan quan tri vien | Tra cuu, them, sua, xoa truong |

Dang nhap dung chung endpoint `POST /api/auth/login`.

Backend tu nhan biet loai tai khoan theo `identifier`:

- Neu `identifier` co dang email, tim theo cot `email`.
- Neu khong phai email, tim theo cot `nickname`.
- Sau khi mat khau dung, response tra ve `role` va `redirectTo`.
- FE dung `role` hoac `redirectTo` de dua nguoi dung vao dung trang:
  - `ADMIN` -> `/admin`
  - `USER` -> `/`

## 4. API Contract

Base URL de xuat: `/api`

Tat ca response loi nen theo format chung:

```json
{
  "message": "Thong bao loi ngan gon",
  "code": "ERROR_CODE",
  "details": {}
}
```

### 4.1. Dang Ky Tai Khoan Biet Danh

`POST /api/auth/register`

Tao tai khoan biet danh voi role mac dinh la `USER`.

Request body:

```json
{
  "nickname": "student_01",
  "password": "123456"
}
```

Validation:

- `nickname` bat buoc.
- `nickname` khong duoc trung voi tai khoan da co.
- `nickname` chi gom chu cai, so, khoang trang, dau `_`.
- `nickname` phai bat dau bang chu cai hoac `_`.
- `password` bat buoc.
- `password` dai tu 3 den 30 ky tu.

Success response `201`:

```json
{
  "user": {
    "id": "uuid",
    "email": null,
    "nickname": "student_01",
    "role": "USER"
  }
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Du lieu dau vao khong hop le |
| `409` | `NICKNAME_EXISTS` | Biet danh da duoc su dung |

### 4.2. Dang Nhap He Thong

`POST /api/auth/login`

Dung chung cho admin va user.

Request body:

```json
{
  "identifier": "admin@example.com",
  "password": "admin_password"
}
```

Trong do:

- `identifier` co the la email admin.
- `identifier` co the la nickname user.

Validation:

- `identifier` bat buoc.
- `password` bat buoc.
- Tai khoan phai ton tai.
- Mat khau phai khop voi `passwordHash`.

Success response cho admin `200`:

```json
{
  "accessToken": "jwt",
  "user": {
    "id": "uuid",
    "email": "admin@example.com",
    "nickname": null,
    "role": "ADMIN"
  },
  "redirectTo": "/admin"
}
```

Success response cho user `200`:

```json
{
  "accessToken": "jwt",
  "user": {
    "id": "uuid",
    "email": null,
    "nickname": "student_01",
    "role": "USER"
  },
  "redirectTo": "/"
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Thieu identifier hoac password |
| `401` | `INVALID_CREDENTIALS` | Tai khoan hoac mat khau khong dung |

### 4.3. Lay Thong Tin Tai Khoan Hien Tai

`GET /api/auth/me`

Can header:

```http
Authorization: Bearer <accessToken>
```

Success response `200`:

```json
{
  "user": {
    "id": "uuid",
    "email": "admin@example.com",
    "nickname": null,
    "role": "ADMIN"
  }
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Khong co token hoac token khong hop le |

### 4.4. Tra Cuu Danh Sach Truong Hoc

`GET /api/universities`

Public endpoint. Khach chua dang nhap, user va admin deu duoc goi.

Query params:

| Param | Kieu | Bat buoc | Mo ta |
| --- | --- | --- | --- |
| `q` | string | Khong | Tim theo ten, dia chi, mo ta |
| `page` | number | Khong | Mac dinh `1` |
| `limit` | number | Khong | Mac dinh `10`, toi da `100` |

Success response `200`:

```json
{
  "items": [
    {
      "id": "uuid",
      "name": "Truong Dai hoc Cong nghe Thong tin",
      "address": "TP. Ho Chi Minh",
      "description": "Truong thanh vien DHQG-HCM",
      "createdAt": "2026-05-24T00:00:00.000Z",
      "updatedAt": "2026-05-24T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10
}
```

Business rules:

- Chi tra ve truong co `deletedAt = null`.
- Neu co `q`, tim kiem khong phan biet hoa thuong.
- Ket qua sap xep theo `createdAt` giam dan hoac `name` tang dan, thong nhat trong backend.

### 4.5. Lay Chi Tiet Truong Hoc

`GET /api/universities/:id`

Public endpoint. Khach chua dang nhap, user va admin deu duoc goi.

Success response `200`:

```json
{
  "university": {
    "id": "uuid",
    "name": "Truong Dai hoc Cong nghe Thong tin",
    "address": "TP. Ho Chi Minh",
    "description": "Truong thanh vien DHQG-HCM",
    "createdAt": "2026-05-24T00:00:00.000Z",
    "updatedAt": "2026-05-24T00:00:00.000Z"
  }
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `404` | `UNIVERSITY_NOT_FOUND` | Khong ton tai hoac da bi xoa |

### 4.6. Admin Them Truong Hoc

`POST /api/admin/universities`

Chi `ADMIN` duoc goi.

Can header:

```http
Authorization: Bearer <accessToken>
```

Request body:

```json
{
  "name": "Truong Dai hoc Cong nghe Thong tin",
  "address": "TP. Ho Chi Minh",
  "description": "Truong thanh vien DHQG-HCM"
}
```

Validation:

- `name` bat buoc.
- `name` khong duoc trung voi truong hoc chua bi xoa.
- `address` co the de trong nhung nen gui chuoi rong neu FE chua co du lieu.
- `description` co the de trong nhung nen gui chuoi rong neu FE chua co du lieu.

Success response `201`:

```json
{
  "university": {
    "id": "uuid",
    "name": "Truong Dai hoc Cong nghe Thong tin",
    "address": "TP. Ho Chi Minh",
    "description": "Truong thanh vien DHQG-HCM",
    "createdAt": "2026-05-24T00:00:00.000Z",
    "updatedAt": "2026-05-24T00:00:00.000Z"
  }
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Chua dang nhap hoac token sai |
| `403` | `FORBIDDEN` | Khong phai admin |
| `400` | `VALIDATION_ERROR` | Du lieu dau vao khong hop le |
| `409` | `UNIVERSITY_NAME_EXISTS` | Ten truong da ton tai |

### 4.7. Admin Sua Truong Hoc

`PATCH /api/admin/universities/:id`

Chi `ADMIN` duoc goi.

Can header:

```http
Authorization: Bearer <accessToken>
```

Request body:

```json
{
  "name": "Truong Dai hoc Cong nghe Thong tin - DHQG-HCM",
  "address": "TP. Ho Chi Minh",
  "description": "Mo ta da cap nhat"
}
```

Validation:

- Truong hoc phai ton tai va `deletedAt = null`.
- Neu cap nhat `name`, ten moi khong duoc rong.
- Neu cap nhat `name`, ten moi khong duoc trung voi truong hoc chua bi xoa khac.

Success response `200`:

```json
{
  "university": {
    "id": "uuid",
    "name": "Truong Dai hoc Cong nghe Thong tin - DHQG-HCM",
    "address": "TP. Ho Chi Minh",
    "description": "Mo ta da cap nhat",
    "createdAt": "2026-05-24T00:00:00.000Z",
    "updatedAt": "2026-05-24T00:00:00.000Z"
  }
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Chua dang nhap hoac token sai |
| `403` | `FORBIDDEN` | Khong phai admin |
| `404` | `UNIVERSITY_NOT_FOUND` | Truong khong ton tai hoac da bi xoa |
| `400` | `VALIDATION_ERROR` | Du lieu dau vao khong hop le |
| `409` | `UNIVERSITY_NAME_EXISTS` | Ten truong da ton tai |

### 4.8. Admin Xoa Truong Hoc

`DELETE /api/admin/universities/:id`

Chi `ADMIN` duoc goi.

Can header:

```http
Authorization: Bearer <accessToken>
```

Business rules:

- Khong xoa cung ban ghi khoi database.
- Cap nhat `deletedAt` bang thoi diem hien tai.
- Truong da xoa khong xuat hien trong API public `GET /api/universities`.

Success response `200`:

```json
{
  "message": "University deleted successfully"
}
```

Error responses:

| Status | Code | Truong hop |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Chua dang nhap hoac token sai |
| `403` | `FORBIDDEN` | Khong phai admin |
| `404` | `UNIVERSITY_NOT_FOUND` | Truong khong ton tai hoac da bi xoa |

## 5. Database

### 5.1. Bang `users`

Dung chung cho admin va tai khoan biet danh.

| Cot | Kieu | Rang buoc | Mo ta |
| --- | --- | --- | --- |
| `id` | UUID | PK | Ma tai khoan |
| `email` | string | unique, nullable | Email admin |
| `nickname` | string | unique, nullable | Biet danh user |
| `passwordHash` | string | not null | Mat khau da hash |
| `role` | enum | `USER`, `ADMIN` | Vai tro |
| `createdAt` | datetime | not null | Ngay tao |
| `updatedAt` | datetime | not null | Ngay cap nhat |

Rang buoc:

- `ADMIN` phai co `email`.
- `USER` phai co `nickname`.
- `email` va `nickname` khong nen cung co gia tri tren mot tai khoan.
- Khong luu plain text password.

Prisma model de xuat:

```prisma
enum Role {
  USER
  ADMIN
}

model User {
  id           String   @id @default(uuid())
  email        String?  @unique
  nickname     String?  @unique
  passwordHash String
  role         Role
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@map("users")
}
```

### 5.2. Bang `universities`

| Cot | Kieu | Rang buoc | Mo ta |
| --- | --- | --- | --- |
| `id` | UUID | PK | Ma truong |
| `name` | string | not null | Ten truong |
| `address` | string | nullable hoac default empty | Dia chi/tinh thanh |
| `description` | string | nullable hoac default empty | Mo ta ngan |
| `createdAt` | datetime | not null | Ngay tao |
| `updatedAt` | datetime | not null | Ngay cap nhat |
| `deletedAt` | datetime | nullable | Soft delete |

Rang buoc:

- Ten truong khong duoc de trong.
- Ten truong khong duoc trung voi truong hoc chua bi xoa.
- API public chi doc cac ban ghi co `deletedAt = null`.

Prisma model de xuat:

```prisma
model University {
  id          String    @id @default(uuid())
  name        String
  address     String    @default("")
  description String    @default("")
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?

  @@index([name])
  @@index([deletedAt])
  @@map("universities")
}
```

Ghi chu ve unique ten truong:

- PostgreSQL nen dung partial unique index de chi unique khi `deletedAt IS NULL`.
- Prisma schema hien chua bieu dien truc tiep partial unique index tot nhu SQL thuan.
- Migration SQL nen them:

```sql
CREATE UNIQUE INDEX universities_name_active_unique
ON universities (LOWER(name))
WHERE deleted_at IS NULL;
```

Neu dung Prisma mac dinh khong custom SQL, backend phai tu kiem tra trung ten truoc khi tao/sua.

## 6. Docker PostgreSQL

File `.env` de xuat:

```env
POSTGRES_DB=lecturer_review_review
POSTGRES_USER=lecturer_review_user
POSTGRES_PASSWORD=lecturer_review_password
DATABASE_URL="postgresql://lecturer_review_user:lecturer_review_password@localhost:5432/lecturer_review_review?schema=public"
JWT_SECRET="change_me_in_real_env"
JWT_EXPIRES_IN="1d"
```

File `docker-compose.yml` de xuat:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: lecturer_review_postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

Lenh khoi dong database:

```bash
docker compose up -d
```

## 7. Middleware Backend

### 7.1. `authenticate`

Dung cho cac API can dang nhap.

Trach nhiem:

- Doc header `Authorization: Bearer <token>`.
- Verify JWT bang `JWT_SECRET`.
- Tim user trong database.
- Gan user vao `req.user`.
- Neu thieu hoac sai token, tra `401 UNAUTHORIZED`.

### 7.2. `requireAdmin`

Dung cho route `/api/admin/*`.

Trach nhiem:

- Yeu cau da qua `authenticate`.
- Kiem tra `req.user.role === "ADMIN"`.
- Neu khong phai admin, tra `403 FORBIDDEN`.

## 8. Cau Truc Thu Muc Backend De Xuat

```text
backend/
  prisma/
    schema.prisma
    migrations/
  src/
    app.ts
    server.ts
    config/
      env.ts
      prisma.ts
    routes/
      auth.routes.ts
      university.routes.ts
      admin-university.routes.ts
    controllers/
      auth.controller.ts
      university.controller.ts
      admin-university.controller.ts
    services/
      auth.service.ts
      university.service.ts
    middlewares/
      authenticate.ts
      requireAdmin.ts
      errorHandler.ts
    validators/
      auth.validator.ts
      university.validator.ts
    types/
      express.d.ts
  docker-compose.yml
  package.json
  tsconfig.json
```

## 9. Business Rules Tom Tat

- Dang nhap admin: email va mat khau khong duoc rong, phai khop tai khoan role `ADMIN`.
- Dang nhap user: nickname va mat khau khong duoc rong, phai khop tai khoan role `USER`.
- Dang ky user: nickname khong trung, dung dinh dang, password dai 3-30 ky tu.
- API login tra `role` va `redirectTo` de FE dieu huong dung trang.
- Chi admin duoc them, sua, xoa truong hoc.
- User va khach chua dang nhap chi duoc tra cuu truong hoc.
- Ten truong khong duoc rong va khong duoc trung voi truong chua bi xoa.
- Xoa truong la soft delete bang `deletedAt`, khong xoa vat ly.
- API public khong tra ban ghi da soft delete.

## 10. Test Plan

### Auth

- Dang ky thanh cong tai khoan biet danh voi role `USER`.
- Dang ky that bai khi nickname trung.
- Dang ky that bai khi nickname sai dinh dang.
- Dang ky that bai khi password ngan hon 3 ky tu hoac dai hon 30 ky tu.
- Dang nhap admin thanh cong va response co `role = "ADMIN"`, `redirectTo = "/admin"`.
- Dang nhap user thanh cong va response co `role = "USER"`, `redirectTo = "/"`.
- Dang nhap that bai khi sai mat khau.

### Authorization

- Khach chua dang nhap goi `GET /api/universities` thanh cong.
- User goi `GET /api/universities` thanh cong.
- User goi `POST /api/admin/universities` bi `403 FORBIDDEN`.
- Khong co token goi `POST /api/admin/universities` bi `401 UNAUTHORIZED`.
- Admin goi API admin thanh cong.

### Universities

- Admin tao truong thanh cong.
- Admin tao truong that bai khi `name` rong.
- Admin tao truong that bai khi trung `name` voi truong dang active.
- Admin sua truong thanh cong.
- Admin xoa truong thanh cong bang soft delete.
- API tra cuu khong tra truong da bi soft delete.
- `GET /api/universities?q=...` loc dung theo ten/dia chi/mo ta.
- `GET /api/universities?page=1&limit=10` tra dung `items`, `total`, `page`, `limit`.

## 11. Ghi Chu Cho FE

- FE login chi can goi `POST /api/auth/login`, khong can tach endpoint admin/user.
- Sau login, FE doc `response.user.role` hoac `response.redirectTo`:
  - `ADMIN`: dieu huong den trang admin se lam sau.
  - `USER`: dieu huong den trang nguoi dung hien tai.
- Trang admin sau nay goi cac endpoint co prefix `/api/admin/*`.
- Tat ca endpoint admin phai gui header:

```http
Authorization: Bearer <accessToken>
```

- Trang nguoi dung hien tai co the bat dau tich hop truoc voi:
  - `GET /api/universities`
  - `GET /api/universities/:id`
