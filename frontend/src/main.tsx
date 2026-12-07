import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { SearchPage } from './pages/SearchPage';
import { CompareLecturersPage } from './pages/CompareLecturersPage';
import { UniversitiesPage } from './pages/UniversitiesPage';
import { ProfessorProfilePage } from './pages/ProfessorProfilePage';
import { LecturerProfilePage } from './pages/LecturerProfilePage';
import { SubmitReviewPage } from './pages/SubmitReviewPage';
import { RequestAddPage } from './pages/RequestAddPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminUniversitiesPage } from './pages/AdminUniversitiesPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminRoute } from './components/auth/AdminRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import './styles.css';
const queryClient = new QueryClient();
const router = createBrowserRouter([{ path: '/', element: <AppLayout />, errorElement: <NotFoundPage />, children: [
  { index: true, element: <LandingPage /> },
  { path: 'search', element: <SearchPage /> },
  { path: 'compare', element: <CompareLecturersPage /> },
  { path: 'universities', element: <UniversitiesPage /> },
  { path: 'universities/:id', element: <UniversitiesPage /> },
  { path: 'lecturers/:id', element: <LecturerProfilePage /> },
  { path: 'professors/:id', element: <ProfessorProfilePage /> },
  { path: 'review', element: <SubmitReviewPage /> },
  { path: 'request', element: <RequestAddPage /> },
  { path: 'auth', element: <AuthPage /> },
  { element: <AdminRoute />, children: [
    { path: 'admin', element: <AdminUniversitiesPage /> }
  ] },
  { element: <ProtectedRoute />, children: [
    { path: 'dashboard', element: <DashboardPage /> }
  ] }
]}]);
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={queryClient}><RouterProvider router={router}/></QueryClientProvider></React.StrictMode>);
