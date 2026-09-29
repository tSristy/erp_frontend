const COMPANY_ID_COOKIE = "erpCompanyId";

function readCookie(name: string) {
  if (typeof document === "undefined") return "";

  const encodedName = `${encodeURIComponent(name)}=`;
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(encodedName));

  if (!cookie) return "";
  return decodeURIComponent(cookie.slice(encodedName.length));
}

export function getCurrentCompanyId(): number | undefined {
  const rawValue = readCookie(COMPANY_ID_COOKIE).trim();
  if (!rawValue) return undefined;

  const companyId = Number(rawValue);
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return undefined;
  }

  return companyId;
}
