"use client";

import AdminDashboard from "@/components/AdminDashboard";
import CreateOrganizationModal from "@/components/CreateOrganizationModal";
import OnboardingFlow from "@/components/OnboardingFlow";
import OrganizationSelector from "@/components/OrganizationSelector";
import { AgencyConfig, UserOrganization } from "@/types";
import { useUser } from "@stackframe/stack";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  createOrganization,
  saveAgencyConfig as dbSaveAgencyConfig,
  getAgencyConfig,
  getUserOrganizations,
  upsertUser,
} from "./actions";

// Default configuration - empty fields
const DEFAULT_CONFIG: AgencyConfig = {
  name: "",
  industry: "",
  description: "",
  onboardingGoal: "",
  tone: "Professional & Formal",
  targetAudience: "",
  maxQuestions: 8,
  theme: {
    primaryColor: "#4f46e5", // Indigo-600
    backgroundColor: "#ffffff",
    textColor: "#111827", // Gray-900
  },
};

export default function Home() {
  const stackUser = useUser();
  const router = useRouter();
  const [organizations, setOrganizations] = useState<UserOrganization[]>([]);
  const [currentOrganization, setCurrentOrganization] =
    useState<UserOrganization | null>(null);
  const [config, setConfig] = useState<AgencyConfig>(DEFAULT_CONFIG);
  const [view, setView] = useState<"admin" | "preview">("admin");
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    // Load user data and organizations
    const loadUserData = async () => {
      if (stackUser) {
        try {
          // Upsert user in database
          await upsertUser({
            id: stackUser.id,
            email: stackUser.primaryEmail || "",
            name: stackUser.displayName || undefined,
            avatar: stackUser.profileImageUrl || undefined,
          });

          // Load user's organizations
          const orgs = await getUserOrganizations(stackUser.id);
          setOrganizations(orgs);

          // Select first organization by default
          if (orgs.length > 0) {
            setCurrentOrganization(orgs[0]);
          } else {
            // No organizations - show create modal
            setShowCreateModal(true);
          }
        } catch (error) {
          console.error("Failed to load user data:", error);
        }
      }
      setIsLoading(false);
    };

    loadUserData();
  }, [stackUser]);

  // Load config when organization changes
  useEffect(() => {
    const loadOrgConfig = async () => {
      if (currentOrganization) {
        try {
          const savedConfig = await getAgencyConfig(currentOrganization.id);
          if (savedConfig) {
            setConfig(savedConfig);
          } else {
            // No config exists yet, use default
            setConfig(DEFAULT_CONFIG);
          }
        } catch (error) {
          console.error("Failed to load organization config:", error);
        }
      }
    };

    loadOrgConfig();
  }, [currentOrganization]);

  useEffect(() => {
    // Hash routing for preview mode
    const handleHashChange = () => {
      if (window.location.hash === "#preview") {
        setView("preview");
      } else {
        setView("admin");
      }
    };

    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleSaveConfig = async (newConfig: AgencyConfig) => {
    setConfig(newConfig);
    if (currentOrganization) {
      try {
        await dbSaveAgencyConfig(currentOrganization.id, newConfig);
      } catch (error) {
        console.error("Failed to save config:", error);
      }
    }
  };

  const handleCreateOrganization = async (name: string) => {
    if (!stackUser) return;

    try {
      const newOrg = await createOrganization(stackUser.id, name);
      const userOrg: UserOrganization = {
        ...newOrg,
        role: "owner",
      };
      setOrganizations([...organizations, userOrg]);
      setCurrentOrganization(userOrg);
    } catch (error) {
      console.error("Failed to create organization:", error);
      throw error;
    }
  };

  const handleLogout = async () => {
    await stackUser?.signOut();
  };

  // Show loading or redirect to sign-in if not authenticated
  if (!stackUser) {
    router.push("/handler/sign-in");
    return;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show organization selector or prompt to create
  if (!currentOrganization) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center max-w-md mx-auto p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Welcome to SmartOnboard
            </h1>
            <p className="text-gray-600 mb-6">
              Create your first organization to get started with client
              onboarding.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Create Organization
            </button>
          </div>
        </div>
        <CreateOrganizationModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateOrganization}
        />
      </>
    );
  }

  if (view === "preview") {
    return (
      <OnboardingFlow
        config={config}
        mode="preview"
        onExit={() => setView("admin")}
        organizationId={currentOrganization.id}
      />
    );
  }

  return (
    <>
      <nav>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">Smart Onboard</h1>
            <OrganizationSelector
              organizations={organizations}
              currentOrganization={currentOrganization}
              onSelectOrganization={setCurrentOrganization}
              onCreateOrganization={() => setShowCreateModal(true)}
            />
          </div>
        </div>
      </nav>

      <AdminDashboard
        user={{
          id: stackUser.id,
          name: stackUser.displayName || "User",
          email: stackUser.primaryEmail || "",
          avatar:
            stackUser.profileImageUrl ||
            "https://api.dicebear.com/7.x/avataaars/svg?seed=User",
        }}
        organization={currentOrganization}
        config={config}
        onSave={handleSaveConfig}
        onStart={() => setView("preview")}
        onLogout={handleLogout}
      />

      <CreateOrganizationModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateOrganization}
      />
    </>
  );
}
