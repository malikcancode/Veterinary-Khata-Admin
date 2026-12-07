import { request } from "./client";

export const uploadsApi = {
  photo: (file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return request<{ url: string }>("/uploads/photo", { method: "POST", form });
  },
};
