import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { NormalizedRegistration } from "./registration-validation";

const SCHEMA_VERSION = 3;

const globalForDb = globalThis as unknown as {
  __sparkverseDb?: DatabaseSync;
  __sparkverseDbPath?: string;
  __sparkverseSchemaVersion?: number;
};

function resolveDbPath(): string {
  return process.env.SPARKVERSE_DB_PATH
    ? path.resolve(process.env.SPARKVERSE_DB_PATH)
    : path.join(process.cwd(), "data", "sparkverse-registrations.sqlite");
}

function initDatabase(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (
    globalForDb.__sparkverseDb &&
    globalForDb.__sparkverseDbPath === dbPath &&
    globalForDb.__sparkverseSchemaVersion === SCHEMA_VERSION
  ) {
    return globalForDb.__sparkverseDb;
  }

  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db =
    globalForDb.__sparkverseDb && globalForDb.__sparkverseDbPath === dbPath
      ? globalForDb.__sparkverseDb
      : new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      college_name TEXT NOT NULL,
      department TEXT NOT NULL,
      year_of_study TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_id_key TEXT NOT NULL,
      college_key TEXT NOT NULL,
      email TEXT NOT NULL,
      email_key TEXT NOT NULL UNIQUE,
      mobile_number TEXT NOT NULL,
      track_id TEXT NOT NULL,
      track_title TEXT NOT NULL,
      participation_type TEXT NOT NULL CHECK(participation_type IN ('individual', 'team')),
      team_name TEXT,
      team_members TEXT,
      previous_experience TEXT,
      relevant_skills TEXT NOT NULL,
      motivation TEXT NOT NULL,
      additional_info TEXT,
      accepted_terms INTEGER NOT NULL CHECK(accepted_terms = 1),
      declaration_accurate INTEGER NOT NULL CHECK(declaration_accurate = 1),
      created_at TEXT NOT NULL,
      UNIQUE(college_key, student_id_key)
    );
    CREATE INDEX IF NOT EXISTS idx_registrations_track ON registrations(track_id);

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL UNIQUE,
      member_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      email_key TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      college_name TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL,
      year_of_study TEXT NOT NULL,
      student_id TEXT NOT NULL,
      mobile_number TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS admins (
      admin_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions(admin_id);

    CREATE TABLE IF NOT EXISTS coordinators (
      id TEXT PRIMARY KEY,
      track_id TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      association TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_coordinators_track ON coordinators(track_id);

    CREATE TABLE IF NOT EXISTS site_content (
      section_key TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data BLOB NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      participant_key TEXT NOT NULL UNIQUE,
      member_id TEXT NOT NULL,
      registration_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      track_id TEXT NOT NULL,
      checked_in_by TEXT NOT NULL,
      checked_in_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_attendance_member ON attendance(member_id);
  `);

  const adminCols = db.prepare("PRAGMA table_info(admins)").all() as Array<{ name: string }>;
  if (!adminCols.some((c) => c.name === "assigned_track_id")) {
    db.exec("ALTER TABLE admins ADD COLUMN assigned_track_id TEXT NOT NULL DEFAULT 'all';");
  }

  const existingAdmin = db.prepare("SELECT admin_id FROM admins WHERE admin_id = 'COORD-01' LIMIT 1").get();
  if (!existingAdmin) {
    const defaultPassword = process.env.SPARKVERSE_ADMIN_PASSWORD || "SparkAdmin@2027";
    db.prepare(
      `INSERT INTO admins (admin_id, name, role, email, password_hash, assigned_track_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "COORD-01",
      "Lead Coordinator",
      "Chief Event Coordinator",
      "coordinator@sparkverse.edu",
      hashPassword(defaultPassword),
      "all",
      new Date().toISOString(),
    );
  }

  const existingInno = db.prepare("SELECT admin_id FROM admins WHERE admin_id = 'COORD-INNO-01' LIMIT 1").get();
  if (!existingInno) {
    const innoPassword = process.env.SPARKVERSE_INNO_PASSWORD || "SparkInno@2027";
    db.prepare(
      `INSERT INTO admins (admin_id, name, role, email, password_hash, assigned_track_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "COORD-INNO-01",
      "Innovation Coordinator",
      "Innovation & Problem Solving Coordinator",
      "innovation.coord@sparkverse.edu",
      hashPassword(innoPassword),
      "innovation",
      new Date().toISOString(),
    );
  }

  // Safe migration for team_size on registrations
  const regCols = db.prepare("PRAGMA table_info(registrations)").all() as Array<{ name: string }>;
  if (!regCols.some((c) => c.name === "team_size")) {
    db.exec("ALTER TABLE registrations ADD COLUMN team_size INTEGER NOT NULL DEFAULT 1;");
  }

  // Safe migration for any existing users table created before member_id existed
  const userCols = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === "member_id")) {
    db.exec("ALTER TABLE users ADD COLUMN member_id TEXT;");
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_member_id ON users(member_id);");

  const unnumbered = db
    .prepare("SELECT id FROM users WHERE member_id IS NULL OR member_id = '' ORDER BY id ASC")
    .all() as Array<{ id: number }>;
  if (unnumbered.length > 0) {
    const updateMember = db.prepare("UPDATE users SET member_id = ? WHERE id = ?");
    for (const row of unnumbered) {
      updateMember.run(nextMemberId(db), row.id);
    }
  }

  globalForDb.__sparkverseDb = db;
  globalForDb.__sparkverseDbPath = dbPath;
  globalForDb.__sparkverseSchemaVersion = SCHEMA_VERSION;
  return db;
}

export class DuplicateRegistrationError extends Error {
  public readonly field: "email" | "studentId";

  constructor(field: "email" | "studentId", message: string) {
    super(message);
    this.name = "DuplicateRegistrationError";
    this.field = field;
  }
}

export class DuplicateUserError extends Error {
  constructor(message = "An account with this email address already exists.") {
    super(message);
    this.name = "DuplicateUserError";
  }
}

export type StoredRegistrationSummary = {
  registrationId: string;
  fullName: string;
  email: string;
  collegeName: string;
  trackId: string;
  trackTitle: string;
  participationType: "individual" | "team";
  teamSize: number;
  teamName: string | null;
  submittedAt: string;
};

export type PublicUser = {
  userId: string;
  memberId: string;
  fullName: string;
  email: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  mobileNumber: string;
  createdAt: string;
};

export type NewUserInput = {
  fullName: string;
  email: string;
  password: string;
  collegeName?: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  mobileNumber?: string;
};

function nextMemberId(db: DatabaseSync): string {
  const row = db
    .prepare(
      "SELECT MAX(CAST(SUBSTR(member_id, 5) AS INTEGER)) AS max_num FROM users WHERE member_id LIKE 'SV27%'",
    )
    .get() as { max_num: number | null } | undefined;
  const nextNum = Math.max(0, Number(row?.max_num ?? 0)) + 1;
  return `SV27${String(nextNum).padStart(3, "0")}`;
}

function generateRegistrationId(): string {
  const year = new Date().getUTCFullYear();
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `SV-${year}-${token}`;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function mapUserRow(row: {
  user_id: string;
  member_id: string;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  year_of_study: string;
  student_id: string;
  mobile_number: string;
  created_at: string;
}): PublicUser {
  return {
    userId: row.user_id,
    memberId: row.member_id,
    fullName: row.full_name,
    email: row.email,
    collegeName: row.college_name,
    department: row.department,
    yearOfStudy: row.year_of_study,
    studentId: row.student_id,
    mobileNumber: row.mobile_number,
    createdAt: row.created_at,
  };
}

export function createRegistration(data: NormalizedRegistration): StoredRegistrationSummary {
  const db = initDatabase();

  const existingByEmail = db
    .prepare("SELECT registration_id FROM registrations WHERE email_key = ? LIMIT 1")
    .get(data.emailKey) as { registration_id: string } | undefined;

  if (existingByEmail) {
    throw new DuplicateRegistrationError(
      "email",
      "A registration with this email address already exists.",
    );
  }

  const existingByStudent = db
    .prepare(
      "SELECT registration_id FROM registrations WHERE college_key = ? AND student_id_key = ? LIMIT 1",
    )
    .get(data.collegeKey, data.studentIdKey) as { registration_id: string } | undefined;

  if (existingByStudent) {
    throw new DuplicateRegistrationError(
      "studentId",
      "A registration with this roll number / student ID for this college already exists.",
    );
  }

  const insert = db.prepare(`
    INSERT INTO registrations (
      registration_id,
      full_name,
      college_name,
      department,
      year_of_study,
      student_id,
      student_id_key,
      college_key,
      email,
      email_key,
      mobile_number,
      track_id,
      track_title,
      participation_type,
      team_size,
      team_name,
      team_members,
      previous_experience,
      relevant_skills,
      motivation,
      additional_info,
      accepted_terms,
      declaration_accurate,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const submittedAt = new Date().toISOString();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const registrationId = generateRegistrationId();
    try {
      insert.run(
        registrationId,
        data.fullName,
        data.collegeName,
        data.department,
        data.yearOfStudy,
        data.studentId,
        data.studentIdKey,
        data.collegeKey,
        data.email,
        data.emailKey,
        data.mobileNumber,
        data.trackId,
        data.trackTitle,
        data.participationType,
        data.teamSize,
        data.teamName,
        data.teamMembers,
        data.previousExperience,
        data.relevantSkills,
        data.motivation,
        data.additionalInfo,
        data.acceptedTerms ? 1 : 0,
        data.declarationAccurate ? 1 : 0,
        submittedAt,
      );

      return {
        registrationId,
        fullName: data.fullName,
        email: data.email,
        collegeName: data.collegeName,
        trackId: data.trackId,
        trackTitle: data.trackTitle,
        participationType: data.participationType,
        teamSize: data.teamSize,
        teamName: data.teamName,
        submittedAt,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("UNIQUE constraint failed: registrations.email_key")) {
        throw new DuplicateRegistrationError(
          "email",
          "A registration with this email address already exists.",
        );
      }
      if (message.includes("UNIQUE constraint failed: registrations.college_key, registrations.student_id_key")) {
        throw new DuplicateRegistrationError(
          "studentId",
          "A registration with this roll number / student ID for this college already exists.",
        );
      }
      if (message.includes("UNIQUE constraint failed: registrations.registration_id") && attempt < 4) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("Could not generate a unique registration ID.");
}

export function getRegistrationStats(): { total: number; byTrack: Record<string, number> } {
  const db = initDatabase();
  const totalRow = db.prepare("SELECT COUNT(*) as total FROM registrations").get() as { total: number };
  const rows = db
    .prepare("SELECT track_id, COUNT(*) as count FROM registrations GROUP BY track_id")
    .all() as Array<{ track_id: string; count: number }>;

  const byTrack: Record<string, number> = {};
  for (const row of rows) {
    byTrack[row.track_id] = Number(row.count);
  }
  return { total: Number(totalRow.total), byTrack };
}

export function createUser(input: NewUserInput): PublicUser {
  const db = initDatabase();
  const emailKey = input.email.toLowerCase();

  const existing = db
    .prepare("SELECT user_id FROM users WHERE email_key = ? LIMIT 1")
    .get(emailKey) as { user_id: string } | undefined;

  if (existing) {
    throw new DuplicateUserError();
  }

  const userId = `USR-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  const passwordHash = hashPassword(input.password);
  const createdAt = new Date().toISOString();
  const collegeName = input.collegeName ?? "";
  const mobileNumber = input.mobileNumber ?? "";

  const insert = db.prepare(`
    INSERT INTO users (
      user_id,
      member_id,
      full_name,
      email,
      email_key,
      password_hash,
      college_name,
      department,
      year_of_study,
      student_id,
      mobile_number,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const memberId = nextMemberId(db);
    try {
      insert.run(
        userId,
        memberId,
        input.fullName,
        input.email,
        emailKey,
        passwordHash,
        collegeName,
        input.department,
        input.yearOfStudy,
        input.studentId,
        mobileNumber,
        createdAt,
      );

      return {
        userId,
        memberId,
        fullName: input.fullName,
        email: input.email,
        collegeName,
        department: input.department,
        yearOfStudy: input.yearOfStudy,
        studentId: input.studentId,
        mobileNumber,
        createdAt,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("UNIQUE constraint failed: users.email_key")) {
        throw new DuplicateUserError();
      }
      if (
        (message.includes("UNIQUE constraint failed: users.member_id") ||
          message.includes("idx_users_member_id")) &&
        attempt < 5
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("Could not generate a unique Sparkverse ID.");
}

export function verifyUserCredentials(memberId: string, password: string): PublicUser | null {
  const db = initDatabase();
  const normalizedId = memberId.trim().toUpperCase();

  const row = db
    .prepare(
      `SELECT user_id, member_id, full_name, email, password_hash, college_name, department, year_of_study, student_id, mobile_number, created_at
       FROM users WHERE UPPER(member_id) = ? LIMIT 1`,
    )
    .get(normalizedId) as
    | {
        user_id: string;
        member_id: string;
        full_name: string;
        email: string;
        password_hash: string;
        college_name: string;
        department: string;
        year_of_study: string;
        student_id: string;
        mobile_number: string;
        created_at: string;
      }
    | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return mapUserRow(row);
}

const SESSION_DAYS = 30;

export function createSession(userId: string): { token: string; expiresAt: string } {
  const db = initDatabase();
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(token);
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(createdAt.toISOString());
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  ).run(tokenHash, userId, expiresAt.toISOString(), createdAt.toISOString());

  return { token, expiresAt: expiresAt.toISOString() };
}

export function getUserBySessionToken(token: string | null | undefined): PublicUser | null {
  if (!token || token.length < 20) return null;
  const db = initDatabase();
  const tokenHash = hashSessionToken(token);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.user_id, u.member_id, u.full_name, u.email, u.college_name, u.department, u.year_of_study, u.student_id, u.mobile_number, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.user_id = s.user_id
       WHERE s.token_hash = ? LIMIT 1`,
    )
    .get(tokenHash) as
    | {
        user_id: string;
        member_id: string;
        full_name: string;
        email: string;
        college_name: string;
        department: string;
        year_of_study: string;
        student_id: string;
        mobile_number: string;
        created_at: string;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (row.expires_at < nowIso) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }

  return mapUserRow(row);
}

export function deleteSession(token: string | null | undefined): void {
  if (!token) return;
  const db = initDatabase();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashSessionToken(token));
}

export function updateUserProfile(
  userId: string,
  input: {
    fullName: string;
    email: string;
    department: string;
    yearOfStudy: string;
    studentId: string;
    mobileNumber: string;
    collegeName?: string;
    currentPassword?: string;
    newPassword?: string;
  },
): PublicUser {
  const db = initDatabase();
  const current = db
    .prepare(
      `SELECT user_id, member_id, full_name, email, password_hash, college_name, department, year_of_study, student_id, mobile_number, created_at
       FROM users WHERE user_id = ? LIMIT 1`,
    )
    .get(userId) as
    | {
        user_id: string;
        member_id: string;
        full_name: string;
        email: string;
        password_hash: string;
        college_name: string;
        department: string;
        year_of_study: string;
        student_id: string;
        mobile_number: string;
        created_at: string;
      }
    | undefined;

  if (!current) {
    throw new Error("Account not found.");
  }

  const nextEmail = input.email.trim().toLowerCase();
  if (nextEmail !== current.email.toLowerCase()) {
    const dup = db
      .prepare("SELECT user_id FROM users WHERE LOWER(email) = ? AND user_id != ? LIMIT 1")
      .get(nextEmail, userId);
    if (dup) {
      throw new DuplicateUserError("Another account already uses this email address.");
    }
  }

  let nextPasswordHash = current.password_hash;
  if (input.newPassword && input.newPassword.length > 0) {
    if (!input.currentPassword || !verifyPassword(input.currentPassword, current.password_hash)) {
      throw new Error("Current password is incorrect.");
    }
    if (input.newPassword.length < 6) {
      throw new Error("New password must be at least 6 characters.");
    }
    nextPasswordHash = hashPassword(input.newPassword);
  }

  db.prepare(
    `UPDATE users SET
       full_name = ?,
       email = ?,
       password_hash = ?,
       college_name = ?,
       department = ?,
       year_of_study = ?,
       student_id = ?,
       mobile_number = ?
     WHERE user_id = ?`,
  ).run(
    input.fullName.trim(),
    nextEmail,
    nextPasswordHash,
    (input.collegeName ?? current.college_name ?? "").trim(),
    input.department.trim(),
    input.yearOfStudy.trim(),
    input.studentId.trim(),
    input.mobileNumber.trim(),
    userId,
  );

  const updated = db
    .prepare(
      `SELECT user_id, member_id, full_name, email, college_name, department, year_of_study, student_id, mobile_number, created_at
       FROM users WHERE user_id = ? LIMIT 1`,
    )
    .get(userId) as {
    user_id: string;
    member_id: string;
    full_name: string;
    email: string;
    college_name: string;
    department: string;
    year_of_study: string;
    student_id: string;
    mobile_number: string;
    created_at: string;
  };

  return mapUserRow(updated);
}

// =========================================================================
// Admin / Coordinator Authentication
// =========================================================================

export interface PublicAdmin {
  adminId: string;
  name: string;
  role: string;
  email: string;
  assignedTrackId: string;
  createdAt: string;
}

export function verifyAdminCredentials(adminId: string, password: string): PublicAdmin | null {
  const db = initDatabase();
  const normalized = adminId.trim().toUpperCase();
  const row = db
    .prepare(
      `SELECT admin_id, name, role, email, assigned_track_id, password_hash, created_at
       FROM admins WHERE UPPER(admin_id) = ? OR LOWER(email) = LOWER(?) LIMIT 1`,
    )
    .get(normalized, adminId.trim()) as
    | {
        admin_id: string;
        name: string;
        role: string;
        email: string;
        assigned_track_id: string;
        password_hash: string;
        created_at: string;
      }
    | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return {
    adminId: row.admin_id,
    name: row.name,
    role: row.role,
    email: row.email,
    assignedTrackId: row.assigned_track_id || "all",
    createdAt: row.created_at,
  };
}

export function createAdminSession(adminId: string): { token: string; expiresAt: string } {
  const db = initDatabase();
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(token);
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + 14 * 24 * 60 * 60 * 1000);

  db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").run(createdAt.toISOString());
  db.prepare(
    "INSERT INTO admin_sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  ).run(tokenHash, adminId, expiresAt.toISOString(), createdAt.toISOString());

  return { token, expiresAt: expiresAt.toISOString() };
}

export function getAdminBySessionToken(token: string | null | undefined): PublicAdmin | null {
  if (!token || token.length < 20) return null;
  const db = initDatabase();
  const tokenHash = hashSessionToken(token);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT a.admin_id, a.name, a.role, a.email, a.assigned_track_id, a.created_at, s.expires_at
       FROM admin_sessions s
       JOIN admins a ON a.admin_id = s.admin_id
       WHERE s.token_hash = ? LIMIT 1`,
    )
    .get(tokenHash) as
    | {
        admin_id: string;
        name: string;
        role: string;
        email: string;
        assigned_track_id: string;
        created_at: string;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (row.expires_at < nowIso) {
    db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }

  return {
    adminId: row.admin_id,
    name: row.name,
    role: row.role,
    email: row.email,
    assignedTrackId: row.assigned_track_id || "all",
    createdAt: row.created_at,
  };
}

export function listAdminAccounts(): PublicAdmin[] {
  const db = initDatabase();
  const rows = db
    .prepare(
      `SELECT admin_id, name, role, email, assigned_track_id, created_at
       FROM admins ORDER BY created_at ASC`,
    )
    .all() as Array<{
    admin_id: string;
    name: string;
    role: string;
    email: string;
    assigned_track_id: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    adminId: row.admin_id,
    name: row.name,
    role: row.role,
    email: row.email,
    assignedTrackId: row.assigned_track_id || "all",
    createdAt: row.created_at,
  }));
}

function nextCoordinatorLoginId(db: DatabaseSync, assignedTrackId: string): string {
  const prefixMap: Record<string, string> = {
    innovation: "COORD-INNO-",
    entrepreneurship: "COORD-ENTR-",
    technology: "COORD-TECH-",
    pitching: "COORD-PITCH-",
    creative: "COORD-CREA-",
  };
  const prefix = prefixMap[assignedTrackId] ?? "COORD-";
  const rows = db
    .prepare("SELECT admin_id FROM admins WHERE UPPER(admin_id) LIKE ?")
    .all(`${prefix}%`) as Array<{ admin_id: string }>;

  let maxNum = 0;
  for (const r of rows) {
    const tail = r.admin_id.toUpperCase().slice(prefix.length);
    const n = Number.parseInt(tail, 10);
    if (Number.isFinite(n) && n > maxNum) {
      maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(2, "0")}`;
}

export function createAdminAccount(input: {
  adminId?: string;
  name: string;
  role: string;
  email?: string;
  password: string;
  assignedTrackId: string;
}): PublicAdmin {
  const db = initDatabase();
  const track = input.assignedTrackId.trim() || "all";
  const adminId = input.adminId?.trim()
    ? input.adminId.trim().toUpperCase()
    : nextCoordinatorLoginId(db, track);
  const email = (input.email?.trim() || `${adminId.toLowerCase()}@sparkverse.edu`).toLowerCase();
  const createdAt = new Date().toISOString();
  const existing = db
    .prepare("SELECT admin_id FROM admins WHERE UPPER(admin_id) = ? LIMIT 1")
    .get(adminId);
  if (existing) {
    throw new Error(`Coordinator ID "${adminId}" already exists.`);
  }

  db.prepare(
    `INSERT INTO admins (admin_id, name, role, email, password_hash, assigned_track_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    adminId,
    input.name.trim(),
    input.role.trim(),
    email,
    hashPassword(input.password),
    track,
    createdAt,
  );

  return {
    adminId,
    name: input.name.trim(),
    role: input.role.trim(),
    email,
    assignedTrackId: track,
    createdAt,
  };
}

export function updateAdminAccount(input: {
  adminId: string;
  name: string;
  role: string;
  email?: string;
  assignedTrackId: string;
  password?: string;
}): PublicAdmin {
  const db = initDatabase();
  const adminId = input.adminId.trim().toUpperCase();
  const existing = db
    .prepare(
      `SELECT admin_id, name, role, email, password_hash, assigned_track_id, created_at
       FROM admins WHERE UPPER(admin_id) = ? LIMIT 1`,
    )
    .get(adminId) as
    | {
        admin_id: string;
        name: string;
        role: string;
        email: string;
        password_hash: string;
        assigned_track_id: string;
        created_at: string;
      }
    | undefined;

  if (!existing) {
    throw new Error(`Coordinator ID "${adminId}" not found.`);
  }

  const nextTrack = adminId === "COORD-01" ? "all" : input.assignedTrackId.trim() || "all";
  const nextEmail = (input.email?.trim() || existing.email).toLowerCase();
  const nextPasswordHash =
    input.password && input.password.trim().length > 0
      ? hashPassword(input.password)
      : existing.password_hash;

  db.prepare(
    `UPDATE admins
     SET name = ?, role = ?, email = ?, assigned_track_id = ?, password_hash = ?
     WHERE UPPER(admin_id) = ?`,
  ).run(
    input.name.trim(),
    input.role.trim() || existing.role,
    nextEmail,
    nextTrack,
    nextPasswordHash,
    adminId,
  );

  return {
    adminId: existing.admin_id,
    name: input.name.trim(),
    role: input.role.trim() || existing.role,
    email: nextEmail,
    assignedTrackId: nextTrack,
    createdAt: existing.created_at,
  };
}

export function deleteAdminAccount(adminId: string): boolean {
  const db = initDatabase();
  const normalized = adminId.trim().toUpperCase();
  if (normalized === "COORD-01") {
    throw new Error("Chief Admin account COORD-01 cannot be deleted.");
  }
  const res = db.prepare("DELETE FROM admins WHERE UPPER(admin_id) = ?").run(normalized);
  return Number(res.changes) > 0;
}

export function deleteAdminSession(token: string | null | undefined): void {
  if (!token) return;
  const db = initDatabase();
  db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(hashSessionToken(token));
}

// =========================================================================
// Coordinators CRUD
// =========================================================================

export interface CoordinatorRecord {
  id: string;
  trackId: string;
  name: string;
  role: string;
  association: string;
  phone: string;
  email: string;
  photoUrl: string;
  sortOrder: number;
  updatedAt: string;
}

export function listCoordinators(trackId?: string): CoordinatorRecord[] {
  const db = initDatabase();
  const rows = (
    trackId
      ? db
          .prepare(
            `SELECT id, track_id, name, role, association, phone, email, photo_url, sort_order, updated_at
             FROM coordinators WHERE track_id = ? OR track_id = 'all'
             ORDER BY sort_order ASC, updated_at DESC`,
          )
          .all(trackId)
      : db
          .prepare(
            `SELECT id, track_id, name, role, association, phone, email, photo_url, sort_order, updated_at
             FROM coordinators
             ORDER BY track_id ASC, sort_order ASC, updated_at DESC`,
          )
          .all()
  ) as Array<{
    id: string;
    track_id: string;
    name: string;
    role: string;
    association: string;
    phone: string;
    email: string;
    photo_url: string;
    sort_order: number;
    updated_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    trackId: row.track_id,
    name: row.name,
    role: row.role,
    association: row.association,
    phone: row.phone,
    email: row.email,
    photoUrl: row.photo_url,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  }));
}

export function upsertCoordinator(input: {
  id?: string;
  trackId: string;
  name: string;
  role: string;
  association: string;
  phone: string;
  email: string;
  photoUrl: string;
  sortOrder?: number;
}): CoordinatorRecord {
  const db = initDatabase();
  const id = input.id?.trim() || `coord_${crypto.randomBytes(6).toString("hex")}`;
  const updatedAt = new Date().toISOString();
  const sortOrder = typeof input.sortOrder === "number" ? input.sortOrder : 0;

  db.prepare(
    `INSERT INTO coordinators (id, track_id, name, role, association, phone, email, photo_url, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       track_id = excluded.track_id,
       name = excluded.name,
       role = excluded.role,
       association = excluded.association,
       phone = excluded.phone,
       email = excluded.email,
       photo_url = excluded.photo_url,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at`,
  ).run(
    id,
    input.trackId.trim() || "all",
    input.name.trim(),
    input.role.trim(),
    input.association.trim(),
    input.phone.trim(),
    input.email.trim(),
    input.photoUrl.trim(),
    sortOrder,
    updatedAt,
  );

  return {
    id,
    trackId: input.trackId.trim() || "all",
    name: input.name.trim(),
    role: input.role.trim(),
    association: input.association.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    photoUrl: input.photoUrl.trim(),
    sortOrder,
    updatedAt,
  };
}

export function deleteCoordinator(id: string): boolean {
  const db = initDatabase();
  const res = db.prepare("DELETE FROM coordinators WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// =========================================================================
// Site CMS Content
// =========================================================================

import { mergeSiteContent, type SiteContent, type SiteSectionKey } from "@/lib/cms";

export function getSiteContent(): SiteContent {
  const db = initDatabase();
  const rows = db
    .prepare("SELECT section_key, data_json FROM site_content")
    .all() as Array<{ section_key: string; data_json: string }>;

  const partial: Partial<Record<SiteSectionKey, unknown>> = {};
  for (const row of rows) {
    try {
      partial[row.section_key as SiteSectionKey] = JSON.parse(row.data_json);
    } catch {
      // ignore malformed JSON
    }
  }
  return mergeSiteContent(partial);
}

export function saveSiteContentSection(sectionKey: SiteSectionKey, data: unknown): SiteContent {
  const db = initDatabase();
  const updatedAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_content (section_key, data_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(section_key) DO UPDATE SET
       data_json = excluded.data_json,
       updated_at = excluded.updated_at`,
  ).run(sectionKey, JSON.stringify(data), updatedAt);

  return getSiteContent();
}

// =========================================================================
// Image Uploads
// =========================================================================

export interface UploadRecord {
  id: string;
  filename: string;
  mimeType: string;
  data: Uint8Array;
  sizeBytes: number;
  createdAt: string;
}

export function saveUpload(input: {
  filename: string;
  mimeType: string;
  data: Uint8Array;
}): { id: string; url: string; sizeBytes: number } {
  const db = initDatabase();
  const id = `upl_${crypto.randomBytes(8).toString("hex")}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO uploads (id, filename, mime_type, data, size_bytes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, input.filename, input.mimeType, input.data, input.data.byteLength, createdAt);

  return {
    id,
    url: `/api/uploads/${id}`,
    sizeBytes: input.data.byteLength,
  };
}

export function getUploadById(id: string): UploadRecord | null {
  const db = initDatabase();
  const row = db
    .prepare("SELECT id, filename, mime_type, data, size_bytes, created_at FROM uploads WHERE id = ? LIMIT 1")
    .get(id) as
    | {
        id: string;
        filename: string;
        mime_type: string;
        data: Uint8Array;
        size_bytes: number;
        created_at: string;
      }
    | undefined;

  if (!row) return null;
  return {
    id: row.id,
    filename: row.filename,
    mimeType: row.mime_type,
    data: row.data,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

// =========================================================================
// QR Attendance & Participant Lookup
// =========================================================================

export interface AttendanceRecord {
  id: string;
  participantKey: string;
  memberId: string;
  registrationId: string;
  fullName: string;
  trackId: string;
  checkedInBy: string;
  checkedInAt: string;
}

export interface RegistrationSummary {
  registrationId: string;
  fullName: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  email: string;
  mobileNumber: string;
  trackId: string;
  trackTitle: string;
  participationType: string;
  teamSize: number;
  teamName: string | null;
  teamMembers: string | null;
  relevantSkills: string;
  motivation: string;
  submittedAt: string;
}

export function getRegistrationsByStudent(email: string, studentId: string): RegistrationSummary[] {
  const db = initDatabase();
  const rows = db
    .prepare(
      `SELECT * FROM registrations
       WHERE LOWER(email) = LOWER(?) OR (? != '' AND UPPER(student_id) = UPPER(?))
       ORDER BY created_at DESC`,
    )
    .all(email.trim(), studentId.trim(), studentId.trim()) as Array<Record<string, unknown>>;
  return rows.map(mapRegistrationSummary);
}

export function listAllRegistrations(trackFilter?: string): RegistrationSummary[] {
  const db = initDatabase();
  const scopedTrack = trackFilter && trackFilter !== "all" ? trackFilter.trim() : "";
  const rows = (
    scopedTrack
      ? db
          .prepare(`SELECT * FROM registrations WHERE track_id = ? ORDER BY created_at DESC`)
          .all(scopedTrack)
      : db.prepare(`SELECT * FROM registrations ORDER BY created_at DESC`).all()
  ) as Array<Record<string, unknown>>;
  return rows.map(mapRegistrationSummary);
}

export interface ParticipantLookupResult {
  found: boolean;
  participantKey: string;
  memberId: string;
  registrationId: string;
  user: PublicUser | null;
  registrations: RegistrationSummary[];
  attendance: AttendanceRecord | null;
}

function mapRegistrationSummary(row: Record<string, unknown>): RegistrationSummary {
  return {
    registrationId: String(row.registration_id ?? ""),
    fullName: String(row.full_name ?? ""),
    collegeName: String(row.college_name ?? ""),
    department: String(row.department ?? ""),
    yearOfStudy: String(row.year_of_study ?? ""),
    studentId: String(row.student_id ?? ""),
    email: String(row.email ?? ""),
    mobileNumber: String(row.mobile_number ?? ""),
    trackId: String(row.track_id ?? ""),
    trackTitle: String(row.track_title ?? ""),
    participationType: String(row.participation_type ?? "individual"),
    teamSize: Number(row.team_size ?? 1) || 1,
    teamName: row.team_name ? String(row.team_name) : null,
    teamMembers: row.team_members ? String(row.team_members) : null,
    relevantSkills: String(row.relevant_skills ?? ""),
    motivation: String(row.motivation ?? ""),
    submittedAt: String(row.created_at ?? ""),
  };
}

function mapAttendanceRow(row: Record<string, unknown>): AttendanceRecord {
  return {
    id: String(row.id ?? ""),
    participantKey: String(row.participant_key ?? ""),
    memberId: String(row.member_id ?? ""),
    registrationId: String(row.registration_id ?? ""),
    fullName: String(row.full_name ?? ""),
    trackId: String(row.track_id ?? ""),
    checkedInBy: String(row.checked_in_by ?? ""),
    checkedInAt: String(row.checked_in_at ?? ""),
  };
}

export function lookupParticipantForAttendance(rawCode: string): ParticipantLookupResult {
  const db = initDatabase();
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return {
      found: false,
      participantKey: "",
      memberId: "",
      registrationId: "",
      user: null,
      registrations: [],
      attendance: null,
    };
  }

  let lookupToken = trimmed;
  const passUrlMatch = trimmed.match(/\/pass\/([^/?#]+)/i);
  if (passUrlMatch) {
    lookupToken = decodeURIComponent(passUrlMatch[1]).trim();
  } else if (trimmed.toUpperCase().startsWith("SPARKVERSE:STUDENT:")) {
    lookupToken = trimmed.slice("SPARKVERSE:STUDENT:".length).trim();
  } else if (trimmed.toUpperCase().startsWith("SPARKVERSE:REG:")) {
    lookupToken = trimmed.slice("SPARKVERSE:REG:".length).trim();
  } else if (trimmed.toUpperCase().startsWith("SPARKVERSE:COORD:")) {
    lookupToken = trimmed.slice("SPARKVERSE:COORD:".length).trim();
  }

  // 1. Try matching a student user by member_id, email, or student_id
  const userRow = db
    .prepare(
      `SELECT user_id, member_id, full_name, email, college_name, department, year_of_study, student_id, mobile_number, created_at
       FROM users
       WHERE UPPER(member_id) = UPPER(?) OR LOWER(email) = LOWER(?) OR UPPER(student_id) = UPPER(?)
       LIMIT 1`,
    )
    .get(lookupToken, lookupToken, lookupToken) as
    | {
        user_id: string;
        member_id: string;
        full_name: string;
        email: string;
        college_name: string;
        department: string;
        year_of_study: string;
        student_id: string;
        mobile_number: string;
        created_at: string;
      }
    | undefined;

  let user: PublicUser | null = userRow ? mapUserRow(userRow) : null;

  // 2. Try matching registrations by registration_id, or by the matched user's email / student_id
  const regRowsByToken = db
    .prepare(
      `SELECT * FROM registrations
       WHERE UPPER(registration_id) = UPPER(?) OR LOWER(email) = LOWER(?) OR UPPER(student_id) = UPPER(?)
       ORDER BY created_at DESC`,
    )
    .all(lookupToken, lookupToken, lookupToken) as Array<Record<string, unknown>>;

  let registrations = regRowsByToken.map(mapRegistrationSummary);

  if (!user && registrations.length > 0) {
    const firstEmail = registrations[0].email;
    const byEmail = db
      .prepare(
        `SELECT user_id, member_id, full_name, email, college_name, department, year_of_study, student_id, mobile_number, created_at
         FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`,
      )
      .get(firstEmail) as
      | {
          user_id: string;
          member_id: string;
          full_name: string;
          email: string;
          college_name: string;
          department: string;
          year_of_study: string;
          student_id: string;
          mobile_number: string;
          created_at: string;
        }
      | undefined;
    if (byEmail) {
      user = mapUserRow(byEmail);
    }
  }

  if (user && registrations.length === 0) {
    const byUserEmail = db
      .prepare(
        `SELECT * FROM registrations WHERE LOWER(email) = LOWER(?) ORDER BY created_at DESC`,
      )
      .all(user.email) as Array<Record<string, unknown>>;
    registrations = byUserEmail.map(mapRegistrationSummary);
  }

  if (!user && registrations.length === 0) {
    return {
      found: false,
      participantKey: "",
      memberId: "",
      registrationId: "",
      user: null,
      registrations: [],
      attendance: null,
    };
  }

  const memberId = user?.memberId || "";
  const registrationId = registrations[0]?.registrationId || "";
  const participantKey = memberId || registrationId;

  const attRow = db
    .prepare(
      `SELECT * FROM attendance
       WHERE UPPER(participant_key) = UPPER(?)
          OR (? != '' AND UPPER(member_id) = UPPER(?))
          OR (? != '' AND UPPER(registration_id) = UPPER(?))
       LIMIT 1`,
    )
    .get(participantKey, memberId, memberId, registrationId, registrationId) as
    | Record<string, unknown>
    | undefined;

  return {
    found: true,
    participantKey,
    memberId,
    registrationId,
    user,
    registrations,
    attendance: attRow ? mapAttendanceRow(attRow) : null,
  };
}

export function markParticipantAttendance(input: {
  participantKey: string;
  memberId: string;
  registrationId: string;
  fullName: string;
  trackId: string;
  checkedInBy: string;
}): AttendanceRecord {
  const db = initDatabase();
  const id = `att_${crypto.randomBytes(6).toString("hex")}`;
  const checkedInAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO attendance (id, participant_key, member_id, registration_id, full_name, track_id, checked_in_by, checked_in_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(participant_key) DO UPDATE SET
       member_id = excluded.member_id,
       registration_id = excluded.registration_id,
       full_name = excluded.full_name,
       track_id = excluded.track_id,
       checked_in_by = excluded.checked_in_by,
       checked_in_at = excluded.checked_in_at`,
  ).run(
    id,
    input.participantKey.trim(),
    input.memberId.trim(),
    input.registrationId.trim(),
    input.fullName.trim(),
    input.trackId.trim() || "general",
    input.checkedInBy.trim(),
    checkedInAt,
  );

  const row = db
    .prepare("SELECT * FROM attendance WHERE participant_key = ? LIMIT 1")
    .get(input.participantKey.trim()) as Record<string, unknown>;
  return mapAttendanceRow(row);
}

export function unmarkParticipantAttendance(participantKey: string): boolean {
  const db = initDatabase();
  const res = db
    .prepare("DELETE FROM attendance WHERE UPPER(participant_key) = UPPER(?)")
    .run(participantKey.trim());
  return Number(res.changes) > 0;
}

export interface RosterEntry {
  participantKey: string;
  memberId: string;
  registrationId: string;
  fullName: string;
  email: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  mobileNumber: string;
  trackTitle: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
}

export function listAttendanceRoster(trackFilter?: string): RosterEntry[] {
  const db = initDatabase();
  const scopedTrack = trackFilter && trackFilter !== "all" ? trackFilter.trim() : "";

  const usersRows = db
    .prepare(
      `SELECT member_id, full_name, email, college_name, department, year_of_study, student_id, mobile_number
       FROM users ORDER BY member_id ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  const regRows = (
    scopedTrack
      ? db
          .prepare(`SELECT * FROM registrations WHERE track_id = ? ORDER BY created_at DESC`)
          .all(scopedTrack)
      : db.prepare(`SELECT * FROM registrations ORDER BY created_at DESC`).all()
  ) as Array<Record<string, unknown>>;

  const attRows = db
    .prepare(`SELECT * FROM attendance`)
    .all() as Array<Record<string, unknown>>;

  const attByKey = new Map<string, AttendanceRecord>();
  for (const row of attRows) {
    const rec = mapAttendanceRow(row);
    attByKey.set(rec.participantKey.toUpperCase(), rec);
    if (rec.memberId) attByKey.set(rec.memberId.toUpperCase(), rec);
    if (rec.registrationId) attByKey.set(rec.registrationId.toUpperCase(), rec);
  }

  const regsByEmail = new Map<string, RegistrationSummary[]>();
  for (const row of regRows) {
    const reg = mapRegistrationSummary(row);
    const key = reg.email.toLowerCase();
    const arr = regsByEmail.get(key) ?? [];
    arr.push(reg);
    regsByEmail.set(key, arr);
  }

  const seenEmails = new Set<string>();
  const roster: RosterEntry[] = [];

  for (const u of usersRows) {
    const memberId = String(u.member_id ?? "");
    const email = String(u.email ?? "");
    const userRegs = regsByEmail.get(email.toLowerCase()) ?? [];
    if (scopedTrack && userRegs.length === 0) {
      continue;
    }
    seenEmails.add(email.toLowerCase());
    const primaryReg = userRegs[0];
    const att =
      attByKey.get(memberId.toUpperCase()) ||
      (primaryReg ? attByKey.get(primaryReg.registrationId.toUpperCase()) : undefined);

    roster.push({
      participantKey: memberId,
      memberId,
      registrationId: primaryReg?.registrationId ?? "",
      fullName: String(u.full_name ?? ""),
      email,
      collegeName: String(u.college_name ?? "") || primaryReg?.collegeName || "",
      department: String(u.department ?? ""),
      yearOfStudy: String(u.year_of_study ?? ""),
      studentId: String(u.student_id ?? ""),
      mobileNumber: String(u.mobile_number ?? "") || primaryReg?.mobileNumber || "",
      trackTitle: userRegs.map((r) => r.trackTitle).join(", ") || "General Pass",
      checkedInAt: att?.checkedInAt ?? null,
      checkedInBy: att?.checkedInBy ?? null,
    });
  }

  for (const row of regRows) {
    const reg = mapRegistrationSummary(row);
    if (seenEmails.has(reg.email.toLowerCase())) continue;
    const att = attByKey.get(reg.registrationId.toUpperCase());
    roster.push({
      participantKey: reg.registrationId,
      memberId: "",
      registrationId: reg.registrationId,
      fullName: reg.fullName,
      email: reg.email,
      collegeName: reg.collegeName,
      department: reg.department,
      yearOfStudy: reg.yearOfStudy,
      studentId: reg.studentId,
      mobileNumber: reg.mobileNumber,
      trackTitle: reg.trackTitle,
      checkedInAt: att?.checkedInAt ?? null,
      checkedInBy: att?.checkedInBy ?? null,
    });
  }

  return roster;
}
