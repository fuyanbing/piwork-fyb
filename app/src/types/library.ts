export type LibraryFile = {
  id: string;
  name: string;
  kind: "file" | "folder";
  parentId: string | null;
  documentId?: string | null;
  contentType: string | null;
  updatedAt: string;
  source: string;
  size: number | null;
};
export type Upload = { name: string; contentType: string; url: string };
export function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const key: Record<string, string> = {
    docx: "word",
    doc: "word",
    pdf: "pdf",
    xlsx: "excel",
    xls: "excel",
    csv: "excel",
    pptx: "powerpoint",
    ppt: "powerpoint",
  };
  return key[ext] ? "/images/file-types/" + key[ext] + ".svg" : "";
}
