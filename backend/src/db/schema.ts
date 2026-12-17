import { boolean, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, varchar } from "drizzle-orm/pg-core";

export const applicationStatusEnum = pgEnum('application_status', ['pending', 'accepted', 'rejected']);
export const recruitmentStatusEnum = pgEnum('recruitment_status', ['open', 'closed']);
export const notificationEventTypeEnum = pgEnum('notification_event_type', ['new_application', 'application_status_changed']);

const timestamps = {
  createdAt: timestamp('created_at', { mode: 'date', precision: 3, withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { mode: 'date', precision: 3, withTimezone: true }).defaultNow().notNull().$onUpdateFn(() => new Date()),
};

export const users = pgTable('users', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  email: varchar('email', { length: 320 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  refreshTokenHash: text('refresh_token_hash'),
  ...timestamps,
});

export const profiles = pgTable('profiles', {
  userId: integer('user_id').primaryKey().references(() => users.id),
  fullName: text('full_name').notNull(),
  profilePicturePath: text('profile_picture_path'),
  bio: text('bio'),
  phoneNumber: varchar('phone_number', { length: 25 }),
  skills: text('skills').array().default([]).notNull(),
  socialLinks: jsonb('social_links').$type<Record<string, string>>().default({}).notNull(),
  isOpenToTeam: boolean('is_open_to_team').default(false).notNull(),
  ...timestamps,
});

export const recruitments = pgTable('recruitments', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  creatorId: integer('creator_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  description: text('description').notNull(),
  status: recruitmentStatusEnum('status').default('open').notNull(),
  tags: text('tags').array().default([]).notNull(),
  requiredRoles: text('required_roles').array().default([]).notNull(),
  ...timestamps,
});

export const applications = pgTable('applications', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  applicantId: integer('applicant_id').notNull().references(() => users.id),
  recruitmentId: integer('recruitment_id').notNull().references(() => recruitments.id),
  resumePath: text('resume_path').notNull(),
  note: text('note'),
  appliedRole: text('applied_role').notNull(),
  status: applicationStatusEnum('status').default('pending').notNull(),
  ...timestamps,  
}, (table) => [
  unique().on(table.applicantId, table.recruitmentId)
]);

export const notifications = pgTable('notifications', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  userId: integer('user_id').notNull().references(() => users.id),
  eventType: notificationEventTypeEnum('event_type').notNull(),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at', { mode: 'date', precision: 3, withTimezone: true }).defaultNow().notNull(),
  emailSentAt: timestamp('email_sent_at', { mode: 'date', precision: 3, withTimezone: true }),
  readAt: timestamp('read_at', { mode: 'date', precision: 3, withTimezone: true }),
});