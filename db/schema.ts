import { pgTable, text, serial, integer, timestamp, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table (synced with Neon Auth)
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  avatar: text('avatar'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Organizations table
export const organizations = pgTable('organizations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  slugIdx: uniqueIndex('organizations_slug_idx').on(table.slug),
}));

// Organization members table (many-to-many with roles)
export const organizationMembers = pgTable('organization_members', {
  id: serial('id').primaryKey(),
  organizationId: text('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('member'), // 'owner', 'admin', 'member'
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  orgUserIdx: uniqueIndex('organization_members_org_user_idx').on(table.organizationId, table.userId),
  userIdIdx: index('organization_members_user_id_idx').on(table.userId),
  orgIdIdx: index('organization_members_org_id_idx').on(table.organizationId),
}));

// Agency configurations table (now linked to organizations)
export const agencyConfigs = pgTable('agency_configs', {
  id: serial('id').primaryKey(),
  organizationId: text('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  industry: text('industry').notNull(),
  description: text('description').notNull(),
  onboardingGoal: text('onboarding_goal').notNull(),
  tone: text('tone').notNull(),
  targetAudience: text('target_audience').notNull(),
  maxQuestions: integer('max_questions').notNull().default(8),
  primaryColor: text('primary_color').notNull().default('#4f46e5'),
  backgroundColor: text('background_color').notNull().default('#ffffff'),
  textColor: text('text_color').notNull().default('#111827'),
  flowConfig: jsonb('flow_config'), // Visual flow builder configuration
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  organizationIdIdx: uniqueIndex('agency_configs_organization_id_idx').on(table.organizationId),
}));

// Submissions table (stores client onboarding responses, now linked to organizations)
export const submissions = pgTable('submissions', {
  id: text('id').primaryKey(),
  organizationId: text('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  clientName: text('client_name'),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  organizationIdIdx: index('submissions_organization_id_idx').on(table.organizationId),
  createdAtIdx: index('submissions_created_at_idx').on(table.createdAt),
}));

// Answers table (stores individual question-answer pairs)
export const answers = pgTable('answers', {
  id: serial('id').primaryKey(),
  submissionId: text('submission_id').notNull().references(() => submissions.id, { onDelete: 'cascade' }),
  questionId: text('question_id').notNull(),
  questionText: text('question_text').notNull(),
  value: jsonb('value').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  submissionIdIdx: index('answers_submission_id_idx').on(table.submissionId),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  organizationMemberships: many(organizationMembers),
}));

export const organizationsRelations = relations(organizations, ({ many, one }) => ({
  members: many(organizationMembers),
  agencyConfig: one(agencyConfigs, {
    fields: [organizations.id],
    references: [agencyConfigs.organizationId],
  }),
  submissions: many(submissions),
}));

export const organizationMembersRelations = relations(organizationMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationMembers.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [organizationMembers.userId],
    references: [users.id],
  }),
}));

export const agencyConfigsRelations = relations(agencyConfigs, ({ one }) => ({
  organization: one(organizations, {
    fields: [agencyConfigs.organizationId],
    references: [organizations.id],
  }),
}));

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [submissions.organizationId],
    references: [organizations.id],
  }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  submission: one(submissions, {
    fields: [answers.submissionId],
    references: [submissions.id],
  }),
}));
