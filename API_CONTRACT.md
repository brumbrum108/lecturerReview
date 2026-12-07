# API Contract Cho FE

Tai lieu nay la contract de frontend tich hop backend cho auth, role admin/user va quan ly truong hoc.

## Base URL

Backend mac dinh chay tai:

```text
http://localhost:4000
```

Tat ca endpoint bat dau bang `/api`.

Admin endpoint can header:

```http
Authorization: Bearer <accessToken>
```

## Error Format

```json
{
  "message": "Validation error",
  "code": "VALIDATION_ERROR",
  "details": {}
}
```

## Roles Va Dieu Huong

| Role | Trang FE |
| --- | --- |
| `USER` | `/` |
| `ADMIN` | `/admin` |

FE chi can goi mot API login chung. Backend tra ve `user.role` va `redirectTo`.

## Auth APIs

### Register User

`POST /api/auth/register`

Request:

```json
{
  "nickname": "student_01",
  "password": "123456"
}
```

Response `201`:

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

Errors:

| Status | Code |
| --- | --- |
| `400` | `VALIDATION_ERROR` |
| `409` | `NICKNAME_EXISTS` |

### Login Admin/User

`POST /api/auth/login`

Request:

```json
{
  "identifier": "admin@example.com",
  "password": "admin123"
}
```

`identifier` la email admin hoac nickname user.

Admin response `200`:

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

User response `200`:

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

Errors:

| Status | Code |
| --- | --- |
| `400` | `VALIDATION_ERROR` |
| `401` | `UNAUTHORIZED` |

### Current User

`GET /api/auth/me`

Headers:

```http
Authorization: Bearer <accessToken>
```

Response `200`:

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

## Public University APIs

### List Universities

`GET /api/universities`

Query:

| Param | Type | Default |
| --- | --- | --- |
| `q` | string | none |
| `page` | number | `1` |
| `limit` | number | `10` |

Response `200`:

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

### Get University Detail

`GET /api/universities/:id`

Response `200`:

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

Error:

| Status | Code |
| --- | --- |
| `404` | `UNIVERSITY_NOT_FOUND` |

## Admin University APIs

Tat ca endpoint trong phan nay can role `ADMIN`.

### Create University

`POST /api/admin/universities`

Request:

```json
{
  "name": "Truong Dai hoc Cong nghe Thong tin",
  "address": "TP. Ho Chi Minh",
  "description": "Truong thanh vien DHQG-HCM"
}
```

Response `201`:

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

### Update University

`PATCH /api/admin/universities/:id`

Request:

```json
{
  "name": "Truong Dai hoc Cong nghe Thong tin - DHQG-HCM",
  "address": "TP. Ho Chi Minh",
  "description": "Mo ta moi"
}
```

Response `200`:

```json
{
  "university": {
    "id": "uuid",
    "name": "Truong Dai hoc Cong nghe Thong tin - DHQG-HCM",
    "address": "TP. Ho Chi Minh",
    "description": "Mo ta moi",
    "createdAt": "2026-05-24T00:00:00.000Z",
    "updatedAt": "2026-05-24T00:00:00.000Z"
  }
}
```

### Delete University

`DELETE /api/admin/universities/:id`

Response `200`:

```json
{
  "message": "University deleted successfully"
}
```

Admin errors:

| Status | Code | Meaning |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Token thieu hoac sai |
| `403` | `FORBIDDEN` | Khong phai admin |
| `400` | `VALIDATION_ERROR` | Request sai |
| `404` | `UNIVERSITY_NOT_FOUND` | Truong khong ton tai |
| `409` | `UNIVERSITY_NAME_EXISTS` | Ten truong da ton tai |
