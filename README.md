# LecturerReview - Lecturer Review Platform

Du an gom 2 phan rieng:

- `frontend/`: ung dung React + Vite cho nguoi dung.
- `backend/`: API Node.js + Express + TypeScript + Prisma + PostgreSQL.

Backend hien tai tap trung vao auth, phan quyen `USER`/`ADMIN`, quan ly truong hoc cho admin va tra cuu truong hoc cho public/user.

## Yeu Cau Cai Dat

- Node.js 18+
- npm
- Docker Desktop

## Cau Truc Thu Muc

```text
lecturerReview/
  frontend/                 React + Vite frontend
  backend/                  Express + Prisma backend
  API_CONTRACT.md           Contract de FE tich hop API
  BACKEND_REQUIREMENTS.md   Yeu cau backend
  README.md
```

## Chay Backend

Mo terminal tai root repo:

```powershell
cd .\backend
copy .env.example .env
npm install
docker compose up -d
npm run prisma:migrate
npm run seed
npm run dev
```

Backend chay tai:

```text
http://localhost:4000
```

Kiem tra backend:

```text
GET http://localhost:4000/api/health
```

Tai khoan admin mac dinh trong `.env.example`:

```text
email: admin@example.com
password: admin123
```

Co the doi `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET` trong `backend/.env` truoc khi chay `npm run seed`.

## Chay Frontend

Mo terminal khac:

```powershell
cd .\frontend
npm install
npm run dev
```

Frontend chay tai:

```text
http://localhost:5173
```

## Backend Scripts

Chay trong `backend/`:

```bash
npm run dev              # chay API dev mode
npm run build            # build TypeScript
npm run start            # chay ban build trong dist/
npm run prisma:generate  # generate Prisma Client
npm run prisma:migrate   # tao/ap dung migration database
npm run seed             # tao/cap nhat tai khoan admin
```

## Frontend Scripts

Chay trong `frontend/`:

```bash
npm run dev      # chay Vite dev server
npm run build    # build frontend
npm run preview  # preview ban build
```

## API Chinh

Chi tiet request/response nam trong `API_CONTRACT.md`.

Tom tat endpoint:

- `POST /api/auth/register`: dang ky tai khoan biet danh role `USER`.
- `POST /api/auth/login`: dang nhap chung cho admin/user, tra ve `role` va `redirectTo`.
- `GET /api/auth/me`: lay user hien tai bang JWT.
- `GET /api/universities`: tra cuu danh sach truong hoc.
- `GET /api/universities/:id`: xem chi tiet truong hoc.
- `POST /api/admin/universities`: admin them truong hoc.
- `PATCH /api/admin/universities/:id`: admin sua truong hoc.
- `DELETE /api/admin/universities/:id`: admin xoa mem truong hoc.

Admin API can header:

```http
Authorization: Bearer <accessToken>
```

## Database

PostgreSQL chay bang Docker Compose trong `backend/docker-compose.yml`.

Bang chinh:

- `users`: tai khoan `USER` va `ADMIN`.
- `universities`: danh sach truong hoc, co soft delete bang `deletedAt`.

Prisma schema nam tai:

```text
backend/prisma/schema.prisma
```

## Ghi Chu

- FE da goi backend cho auth, role, tra cuu truong va trang admin quan ly truong.
- FE van dung mock data cho professor, review, dashboard vi backend chua co API cho cac phan nay.
- Khi mo rong trang admin hoac them API moi, dung `API_CONTRACT.md` lam contract.
- Khong commit file `.env`, `node_modules/`, `frontend/dist/`, hoac `backend/dist/`.
