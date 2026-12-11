export const proofByteLimit = 50_000_000;
export const proofBucket = "project-proofs";
export const proofPath = (project: string, version: string) =>
  project + "/" + version + ".mp4";
export const validProofId = (id: unknown): id is string =>
  typeof id === "string" &&
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export type ProofNote = { id: string; atMs: number; body: string };
export type Proof = {
  version: string;
  url: string;
  durationMs: number;
  notes: ProofNote[];
};
export type ProofTarget =
  | { projectId: string; guestToken?: never }
  | { guestToken: string; projectId?: never };
export type ProofResult<T> =
  { ok: true; value: T } | { ok: false; message: string };
