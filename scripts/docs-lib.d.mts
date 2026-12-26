export type Feature = {
  slug: string;
  file: string;
  title: string;
  summary: string;
  order: number;
  body: string;
};

export type PermissionSurface = {
  permissions: string[];
  hostPermissions: string[];
  optionalPermissions: string[];
  contentScriptMatches: string[];
};

export function parseFrontmatter(content: string): {
  data: Record<string, string | number | boolean>;
  body: string;
};
export function loadFeatures(root: string): Promise<Feature[]>;
export function renderReadmeFeatureList(features: Feature[]): string;
export function renderStoreFeatureList(features: Feature[]): string;
export function normalizeDocText(content: string): string;
export function collectPermissionSurface(
  root: string,
  manifest?: Record<string, unknown> | null,
): Promise<PermissionSurface>;
export function readImageSize(buffer: Buffer): {
  width: number;
  height: number;
  type: string;
};
export function validateStoreListing(
  root: string,
  options?: {
    manifest?: Record<string, unknown> | null;
    preferBuiltManifest?: boolean;
  },
): Promise<{
  errors: string[];
  listing: Record<string, unknown>;
  surface: PermissionSurface;
}>;
export function changelogHasVersion(changelog: string, version: string): boolean;
