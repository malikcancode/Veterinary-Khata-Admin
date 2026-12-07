import { buildUrl, NetworkError, ApiError } from "./client";

export type ExportEntity =
  "animals" | "health" | "breeding" | "milk" | "reminders";

/** Downloads a CSV file from the authenticated API. */
export async function downloadCsv(
  path: string,
  query: Record<string, string | undefined>,
  fallbackName: string,
) {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), { credentials: "same-origin" });
  } catch {
    throw new NetworkError();
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new ApiError(res.status, data?.error?.message ?? "Download failed");
  }
  const blob = await res.blob();
  const name =
    /filename="([^"]+)"/.exec(
      res.headers.get("Content-Disposition") ?? "",
    )?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const exportsApi = {
  download: (
    entity: ExportEntity,
    range: { from?: string; to?: string } = {},
  ) => downloadCsv(`/export/${entity}`, range, `${entity}.csv`),
};
