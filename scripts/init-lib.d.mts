export type InitInput = {
  name: string;
  description: string;
  owner: string;
  repo: string;
  author: string;
  packageName: string;
};

export function parseOwnerRepo(value: string): { owner: string; repo: string };
export function derivePackageName(name: string): string;
export function buildReplacements(input: InitInput): Record<string, string>;
export function applyInit(root: string, input: InitInput): Promise<void>;
