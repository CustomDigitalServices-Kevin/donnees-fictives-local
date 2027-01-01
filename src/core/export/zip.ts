import { CFB } from "xlsx";

interface Archive {
  FullPaths: string[];
}
interface Entry {
  content: Uint8Array | number[];
}
/** The part of SheetJS that reads and writes zip files; its own types say "any". */
interface Zip {
  utils: {
    cfb_new: () => Archive;
    cfb_add: (archive: Archive, path: string, content: Uint8Array) => void;
  };
  read: (content: Uint8Array, options: { type: "buffer" }) => Archive;
  find: (archive: Archive, path: string) => Entry | null;
  write: (
    archive: Archive,
    options: { type: "array"; fileType: "zip"; compression: boolean },
  ) => Uint8Array<ArrayBuffer>;
}
const zip = CFB as Zip;

export type Files = ReadonlyMap<string, string>;

const write = (archive: Archive) =>
  zip.write(archive, { type: "array", fileType: "zip", compression: true });

export function toZip(files: Files) {
  const archive = zip.utils.cfb_new();
  const encoder = new TextEncoder();
  for (const [path, text] of files) zip.utils.cfb_add(archive, "/" + path, encoder.encode(text));
  return write(archive);
}

/** Add files to an archive, or rewrite those it already has. */
export function editZip(content: ArrayBuffer, change: (read: (path: string) => string) => Files) {
  const archive = zip.read(new Uint8Array(content), { type: "buffer" });
  const files = change((path) => {
    const entry = zip.find(archive, "/" + path);
    if (!entry) throw Error("Missing part " + path);
    return new TextDecoder().decode(new Uint8Array(entry.content));
  });
  const encoder = new TextEncoder();
  for (const [path, text] of files) {
    const bytes = encoder.encode(text);
    const entry = zip.find(archive, "/" + path);
    if (entry) entry.content = bytes;
    else zip.utils.cfb_add(archive, "/" + path, bytes);
  }
  return write(archive);
}
