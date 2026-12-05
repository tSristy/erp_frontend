import { api } from "@/utils/api.service";
import { cookies } from "next/headers";
import ControlCenterClient from "./ControlCenterClient";
import { redirect } from "next/navigation";

export default async function ModulesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    redirect("/");
  }

  const response = await api.get("/api/v1/security/modules", { token });
  const data = response.success && Array.isArray(response.data) ? response.data : [];

  const modules = data
    .filter(
      (m: any) =>
        m.active === true &&
        m.installed === true &&
        m.visibleInLauncher === true,
    )
    .map((m: any) => ({
      id: m.id,
      name: m.name,
      description: m.category || "",
      url: m.route,
      icon: m.icon,
    }));

  return <ControlCenterClient initialModules={modules} />;
}