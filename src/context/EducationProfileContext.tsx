"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createDefaultProfile,
  type EducationFeatureFlags,
  type InstitutionProfileFormData,
  type InstitutionProfileRecord,
  type TerminologyLabels,
} from "@/types/education/institution-profile";
import {
  fetchActiveInstitutionProfile,
  saveInstitutionProfile,
} from "@/services/education/institution-profile-service";

interface EducationProfileContextValue {
  profile: InstitutionProfileRecord;
  labels: TerminologyLabels;
  features: EducationFeatureFlags;
  source: "backend" | "local-fallback";
  loading: boolean;
  refreshProfile: () => Promise<void>;
  updateProfile: (
    data: InstitutionProfileFormData
  ) => Promise<{ profile: InstitutionProfileRecord; source: "backend" | "local-fallback" }>;
}

const EducationProfileContext = createContext<EducationProfileContextValue | null>(null);

export function EducationProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<InstitutionProfileRecord>(() =>
    createDefaultProfile("MEDICAL_COLLEGE")
  );
  const [source, setSource] = useState<"backend" | "local-fallback">("local-fallback");
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchActiveInstitutionProfile();
      setProfile(result.profile);
      setSource(result.source);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchActiveInstitutionProfile()
      .then((result) => {
        if (cancelled) return;
        setProfile(result.profile);
        setSource(result.source);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateProfile = useCallback(
    async (data: InstitutionProfileFormData) => {
      const result = await saveInstitutionProfile(data, profile.id);
      setProfile(result.profile);
      setSource(result.source);
      return result;
    },
    [profile.id]
  );

  return (
    <EducationProfileContext.Provider
      value={{
        profile,
        labels: profile.labels,
        features: profile.features,
        source,
        loading,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </EducationProfileContext.Provider>
  );
}

export function useEducationProfile() {
  const ctx = useContext(EducationProfileContext);
  if (!ctx) {
    throw new Error("useEducationProfile must be used within EducationProfileProvider");
  }
  return ctx;
}
