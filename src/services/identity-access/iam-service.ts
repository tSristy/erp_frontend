// Compatibility re-exports for IAM consumers. Persisted Module and Menu data now
// comes exclusively from the backend services; no static seed data is kept here.
export {
  buildIamModulePayload,
  createIamModule,
  deleteIamModule,
  emptyIamModuleFormData,
  fetchIamModuleOptions,
  fetchIamModules,
  getIamModuleById,
  mapIamModuleRecord,
  mapIamModuleToFormData,
  updateIamModule,
} from "@/services/identity-access/module-service";

export {
  buildMenuPayload,
  createMenu,
  deleteMenu,
  emptyMenuFormData,
  fetchMenus,
  getMenuById,
  mapMenuRecord,
  mapMenuToFormData,
  updateMenu,
} from "@/services/identity-access/menu-service";
