export type Attendance = 'Mandatory' | 'Optional' | 'Not required';
export type Textbook = 'Required' | 'Recommended' | 'Not used';
export type SortOption = 'highest' | 'reviewed' | 'liked' | 'easiest' | 'hardest' | 'newest' | 'lowest';
export type Role = 'USER' | 'ADMIN';
export interface SessionUser { id: string; email: string | null; nickname: string | null; role: Role; }
export interface AuthResponse { accessToken: string; user: SessionUser; redirectTo: string; }
export interface University { id: string; name: string; city?: string; address?: string; description?: string; createdAt?: string; updatedAt?: string; }
export type LecturerSortOption = 'name' | 'rating' | 'reviewed' | 'easiest' | 'hardest';
export type ReviewSortOption = 'newest' | 'highest' | 'lowest' | 'liked';
export interface Lecturer { id: string; name: string; department: string; universityId: string; universityName: string; averageRating?: number | null; averageDifficulty?: number | null; wouldTakeAgainPercent?: number | null; reviewCount?: number; createdAt?: string; updatedAt?: string; }
// Dữ liệu request thêm trường/professor do user gửi, admin duyệt sau.
export type AddRequestType = 'UNIVERSITY' | 'LECTURER';
export type AddRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export interface AddRequest {
  id: string;
  type: AddRequestType;
  status: AddRequestStatus;
  requesterName: string;
  requesterContact: string;
  universityName: string;
  universityId: string | null;
  address: string;
  description: string;
  lecturerName: string;
  department: string;
  note: string;
  createdEntityId: string | null;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
}
export interface AddRequestPayload {
  type: AddRequestType;
  requesterName?: string;
  requesterContact?: string;
  universityName?: string;
  universityId?: string;
  address?: string;
  description?: string;
  lecturerName?: string;
  department?: string;
  note?: string;
}
export interface Department { id: string; name: string; universityId: string; }
export interface Professor { id: string; name: string; universityId: string; departmentId: string; avatarSeed: string; rating: number; difficulty: number; wouldTakeAgain: number; reviewCount: number; tags: string[]; saved?: boolean; bio: string; }
export interface Review { id: string; professorId: string; lecturerName?: string; universityName?: string; courseCode: string; semester: string; rating: number; difficulty: number; wouldTakeAgain?: boolean; attendance: Attendance; textbook: Textbook; grade?: string; content: string; tags: string[]; likes: number; dislikes: number; createdAt: string; saved?: boolean; userVote?: 1 | -1 | null; reported?: boolean; canEdit?: boolean; }
export interface ReviewFormValues { professorId: string; universityId: string; courseCode: string; semester: string; rating: number; difficulty: number; wouldTakeAgain: 'Yes' | 'No'; attendance: Attendance; textbook: Textbook; grade?: string; content: string; tags: string[]; deviceId: string; }
export interface ReviewListResponse { items: Review[]; total: number; page: number; limit: number; stats: { averageRating: number | null; wouldTakeAgainPercent: number | null; reviewCount: number; }; }
export interface ReviewInteractionSummary { id: string; likes: number; dislikes: number; saved: boolean; userVote: 1 | -1 | null; reported: boolean; }
export type CompareGoal = 'HIGH_GRADE' | 'DEEP_KNOWLEDGE' | 'EASY_PASS';
export type CompareWorkload = 'LOW' | 'MEDIUM' | 'HIGH';
export type CompareStyle = 'STRICT' | 'RELAXED' | 'FUNNY';
export type ComparePriority = 'FINAL_EXAM' | 'PROCESS' | 'ATTENDANCE';
export interface LecturerComparePayload {
  professorAId: string;
  professorBId: string;
  goals: CompareGoal[];
  courseCode?: string;
  workload?: CompareWorkload;
  styles: CompareStyle[];
  priorities: ComparePriority[];
  notes?: string;
}
export interface LecturerComparePerson {
  id: string;
  name: string;
  department: string;
  universityName: string;
  stats: {
    averageRating: number | null;
    averageDifficulty: number | null;
    wouldTakeAgainPercent: number | null;
    reviewCount: number;
    totalReviewCount: number;
    courseMatchedReviewCount: number | null;
    otherReviewCount: number | null;
    dataScope: 'COURSE_AND_GENERAL' | 'ALL_PUBLISHED';
  };
  topTags: Array<{ tag: string; count: number }>;
}
export interface LecturerCompareResult {
  quickCompare: Array<{ criterion: string; professorA: string; professorB: string; winner: 'A' | 'B' | 'TIE' }>;
  narrative: string;
  verdict: {
    winner: 'A' | 'B' | 'TIE';
    recommendedProfessorName: string;
    fitScore: number;
    reasons: string[];
    cautions: string[];
  };
  model: string;
  source: 'gemini' | 'fallback';
}
export interface LecturerCompareResponse {
  professorA: LecturerComparePerson;
  professorB: LecturerComparePerson;
  result: LecturerCompareResult;
}
export interface ReviewReport {
  userId: string;
  reviewId: string;
  reason: string;
  status: 'PENDING' | 'IN_REVIEW' | 'RESOLVED';
  resolvedAt: string | null;
  createdAt: string;
  reporter: { id: string; email: string | null; nickname: string | null };
  review: {
    id: string;
    professorId: string;
    lecturerName: string;
    universityName: string;
    courseCode: string;
    semester: string;
    rating: number;
    difficulty: number;
    content: string;
    createdAt: string;
  };
}
export interface ModerationReview {
  id: string;
  professorId: string;
  lecturerName: string;
  universityName: string;
  courseCode: string;
  semester: string;
  rating: number;
  difficulty: number;
  content: string;
  moderationStatus: 'PUBLISHED' | 'PENDING' | 'REJECTED';
  moderationDecision: 'ALLOW' | 'PENDING' | 'REJECT';
  moderationReason: string;
  moderationModel: string | null;
  moderationScore: number;
  moderationResult: unknown;
  moderatedAt: string | null;
  createdAt: string;
}
