"use server";

import {
  agencyConfigs,
  answers,
  db,
  organizationMembers,
  organizations,
  submissions,
  users,
} from "@/db";
import {
  AgencyConfig as AgencyConfigType,
  Answer,
  Organization,
  Submission,
  UserOrganization,
} from "@/types";
import { and, desc, eq } from "drizzle-orm";

// User operations
export async function upsertUser(userData: {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
}) {
  const [user] = await db
    .insert(users)
    .values(userData)
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email: userData.email,
        name: userData.name,
        avatar: userData.avatar,
        updatedAt: new Date(),
      },
    })
    .returning();
  return user;
}

// Helper function to generate slug from name
function generateSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).substring(2, 10)
  );
}

// Organization operations
export async function createOrganization(
  userId: string,
  name: string
): Promise<Organization> {
  const organizationId = crypto.randomUUID();
  const slug = generateSlug(name);

  // Create organization
  const [organization] = await db
    .insert(organizations)
    .values({
      id: organizationId,
      name,
      slug,
    })
    .returning();

  // Add user as owner
  await db.insert(organizationMembers).values({
    organizationId: organization.id,
    userId,
    role: "owner",
  });

  return {
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}

export async function getUserOrganizations(
  userId: string
): Promise<UserOrganization[]> {
  const memberships = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      role: organizationMembers.role,
      createdAt: organizations.createdAt,
      updatedAt: organizations.updatedAt,
    })
    .from(organizationMembers)
    .innerJoin(
      organizations,
      eq(organizationMembers.organizationId, organizations.id)
    )
    .where(eq(organizationMembers.userId, userId))
    .orderBy(desc(organizations.createdAt));

  return memberships.map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    role: m.role as "owner" | "admin" | "member",
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  }));
}

export async function getOrganizationBySlug(
  slug: string
): Promise<Organization | null> {
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, slug))
    .limit(1);

  if (!organization) return null;

  return {
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}

export async function checkUserOrgPermission(
  userId: string,
  organizationId: string
): Promise<{ isMember: boolean; role: string | null }> {
  const [membership] = await db
    .select()
    .from(organizationMembers)
    .where(
      and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.organizationId, organizationId)
      )
    )
    .limit(1);

  return {
    isMember: !!membership,
    role: membership?.role || null,
  };
}

// Agency config operations
export async function getAgencyConfig(organizationId: string) {
  const [config] = await db
    .select()
    .from(agencyConfigs)
    .where(eq(agencyConfigs.organizationId, organizationId))
    .limit(1);

  if (!config) return null;

  return {
    name: config.name,
    industry: config.industry,
    description: config.description,
    onboardingGoal: config.onboardingGoal,
    tone: config.tone,
    targetAudience: config.targetAudience,
    maxQuestions: config.maxQuestions,
    theme: {
      primaryColor: config.primaryColor,
      backgroundColor: config.backgroundColor,
      textColor: config.textColor,
    },
    flowConfig: config.flowConfig as any, // JSONB field
  };
}

export async function getAgencyConfigByOrgSlug(orgSlug: string) {
  const [result] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.name,
      organizationSlug: organizations.slug,
      configName: agencyConfigs.name,
      configIndustry: agencyConfigs.industry,
      configDescription: agencyConfigs.description,
      configOnboardingGoal: agencyConfigs.onboardingGoal,
      configTone: agencyConfigs.tone,
      configTargetAudience: agencyConfigs.targetAudience,
      configMaxQuestions: agencyConfigs.maxQuestions,
      configPrimaryColor: agencyConfigs.primaryColor,
      configBackgroundColor: agencyConfigs.backgroundColor,
      configTextColor: agencyConfigs.textColor,
      configFlowConfig: agencyConfigs.flowConfig,
    })
    .from(organizations)
    .leftJoin(agencyConfigs, eq(organizations.id, agencyConfigs.organizationId))
    .where(eq(organizations.slug, orgSlug))
    .limit(1);

  if (!result) return null;

  // Return null if organization exists but has no config
  if (!result.configName) return null;

  return {
    organizationId: result.organizationId,
    organizationSlug: result.organizationSlug,
    config: {
      name: result.configName,
      industry: result.configIndustry,
      description: result.configDescription,
      onboardingGoal: result.configOnboardingGoal,
      tone: result.configTone,
      targetAudience: result.configTargetAudience,
      maxQuestions: result.configMaxQuestions,
      theme: {
        primaryColor: result.configPrimaryColor,
        backgroundColor: result.configBackgroundColor,
        textColor: result.configTextColor,
      },
      flowConfig: result.configFlowConfig as any,
    } as AgencyConfigType,
  };
}

export async function saveAgencyConfig(
  organizationId: string,
  config: AgencyConfigType
) {
  const [saved] = await db
    .insert(agencyConfigs)
    .values({
      organizationId,
      name: config.name,
      industry: config.industry,
      description: config.description,
      onboardingGoal: config.onboardingGoal,
      tone: config.tone,
      targetAudience: config.targetAudience,
      maxQuestions: config.maxQuestions,
      primaryColor: config.theme.primaryColor,
      backgroundColor: config.theme.backgroundColor,
      textColor: config.theme.textColor,
      flowConfig: config.flowConfig as any,
    })
    .onConflictDoUpdate({
      target: agencyConfigs.organizationId,
      set: {
        name: config.name,
        industry: config.industry,
        description: config.description,
        onboardingGoal: config.onboardingGoal,
        tone: config.tone,
        targetAudience: config.targetAudience,
        maxQuestions: config.maxQuestions,
        primaryColor: config.theme.primaryColor,
        backgroundColor: config.theme.backgroundColor,
        textColor: config.theme.textColor,
        flowConfig: config.flowConfig as any,
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved;
}

// Submission operations
export async function saveSubmission(
  organizationId: string,
  answersData: Answer[],
  summary: string
): Promise<Submission> {
  // Try to find a name in the answers to label the submission
  const nameAnswer = answersData.find(
    (a) =>
      a.questionText.toLowerCase().includes("name") ||
      a.questionText.toLowerCase().includes("who")
  );

  const submissionId = crypto.randomUUID();
  const submissionsCount = await db
    .select()
    .from(submissions)
    .where(eq(submissions.organizationId, organizationId));

  // Insert submission
  const [submission] = await db
    .insert(submissions)
    .values({
      id: submissionId,
      organizationId,
      clientName: nameAnswer
        ? String(nameAnswer.value)
        : `Client ${submissionsCount.length + 1}`,
      summary,
    })
    .returning();

  // Insert all answers
  if (answersData.length > 0) {
    await db.insert(answers).values(
      answersData.map((answer) => ({
        submissionId,
        questionId: answer.questionId,
        questionText: answer.questionText,
        value: answer.value,
      }))
    );
  }

  return {
    id: submission.id,
    timestamp: submission.createdAt.getTime(),
    answers: answersData,
    summary: submission.summary,
    clientName: submission.clientName || undefined,
  };
}

export async function getSubmissions(
  organizationId: string
): Promise<Submission[]> {
  const submissionsData = await db
    .select()
    .from(submissions)
    .where(eq(submissions.organizationId, organizationId))
    .orderBy(desc(submissions.createdAt));

  const result: Submission[] = [];

  for (const submission of submissionsData) {
    const answersData = await db
      .select()
      .from(answers)
      .where(eq(answers.submissionId, submission.id));

    result.push({
      id: submission.id,
      timestamp: submission.createdAt.getTime(),
      answers: answersData.map((a) => ({
        questionId: a.questionId,
        questionText: a.questionText,
        value: a.value as string | string[] | number | boolean,
      })),
      summary: submission.summary,
      clientName: submission.clientName || undefined,
    });
  }

  return result;
}

export async function clearSubmissions(organizationId: string) {
  await db
    .delete(submissions)
    .where(eq(submissions.organizationId, organizationId));
}
