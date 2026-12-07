import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { authenticate } from './middlewares/authenticate.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { requireAdmin } from './middlewares/requireAdmin.js';
import { adminLecturerRouter } from './routes/admin-lecturer.routes.js';
import { adminAddRequestRouter } from './routes/admin-add-request.routes.js';
import { adminReportRouter } from './routes/admin-report.routes.js';
import { adminUniversityRouter } from './routes/admin-university.routes.js';
import { addRequestRouter } from './routes/add-request.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { lecturerRouter } from './routes/lecturer.routes.js';
import { savedLecturerRouter } from './routes/saved-lecturer.routes.js';
import { savedReviewRouter } from './routes/saved-review.routes.js';
import { reviewRouter } from './routes/review.routes.js';
import { universityRouter } from './routes/university.routes.js';

export const app = express();

app.use(
  cors({
    // Chi cho frontend da cau hinh goi API kem cookie/credentials.
    origin: env.FRONTEND_ORIGIN,
    credentials: true
  })
);

// Parse JSON body truoc khi vao router de validators co du lieu req.body.
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/add-requests', addRequestRouter);
app.use('/api/lecturers', lecturerRouter);
app.use('/api/me/saved-lecturers', authenticate, savedLecturerRouter);
app.use('/api/me/saved-reviews', authenticate, savedReviewRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/universities', universityRouter);
// Nhom admin luon di qua authenticate va requireAdmin truoc controller.
app.use('/api/admin/lecturers', authenticate, requireAdmin, adminLecturerRouter);
app.use('/api/admin/add-requests', authenticate, requireAdmin, adminAddRequestRouter);
app.use('/api/admin/reports', authenticate, requireAdmin, adminReportRouter);
app.use('/api/admin/universities', authenticate, requireAdmin, adminUniversityRouter);

app.use(notFoundHandler);
// Error handler de cuoi cung de bat loi tu controller/service/validator.
app.use(errorHandler);
