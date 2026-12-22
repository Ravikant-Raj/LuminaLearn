import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import {
  shareCreateSchema,
  shareResourceTypeSchema,
  uuidSchema,
} from "@/lib/validators/schemas";

const RESOURCE_TABLES = { note: "notes", drawing: "drawings", resource: "resources" } as const;
type ResourceType = keyof typeof RESOURCE_TABLES;

async function loadResourceAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  resourceType: ResourceType,
  resourceId: string
) {
  const { data: resource } = await supabase
    .from(RESOURCE_TABLES[resourceType])
    .select("id, user_id, is_public")
    .eq("id", resourceId)
    .maybeSingle();

  if (!resource) return { exists: false, isOwner: false, canView: false, canShare: false };

  const isOwner = resource.user_id === userId;

  const { data: grant } = await supabase
    .from("permissions")
    .select("role")
    .eq("user_id", userId)
    .eq("resource_type", resourceType)
    .eq("resource_id", resourceId)
    .is("revoked_at", null)
    .maybeSingle();

  return {
    exists: true,
    isOwner,
    canView: isOwner || resource.is_public === true || Boolean(grant),
    canShare: isOwner || grant?.role === "admin" || grant?.role === "editor",
  };
}

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const resourceType = new URL(request.url).searchParams.get("resource_type") ?? "";
  const resourceId = new URL(request.url).searchParams.get("resource_id") ?? "";

  if (!shareResourceTypeSchema.safeParse(resourceType).success) {
    return NextResponse.json({ error: "Invalid resource_type" }, { status: 400 });
  }
  if (!uuidSchema.safeParse(resourceId).success) {
    return NextResponse.json({ error: "Invalid resource_id" }, { status: 400 });
  }

  const access = await loadResourceAccess(
    supabase,
    user.id,
    resourceType as ResourceType,
    resourceId
  );
  if (!access.exists) return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  if (!access.canShare) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data: shares, error: dbError } = await supabase
    .from("shares")
    .select(
      "id, note_id, drawing_id, resource_id, shared_by_user_id, shared_with_user_id, shared_with_email, permission, expires_at, revoked_at, created_at, updated_at"
    )
    .eq(`${resourceType}_id`, resourceId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ shares: shares ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, shareCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { resource_type: resourceType, resource_id: resourceId } = parsed.data;

  if (parsed.data.shared_with_user_id === user.id) {
    return NextResponse.json({ error: "Cannot share with yourself" }, { status: 400 });
  }

  const access = await loadResourceAccess(supabase, user.id, resourceType, resourceId);
  if (!access.exists) return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  if (!access.canShare) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (parsed.data.expires_at && new Date(parsed.data.expires_at) <= new Date()) {
    return NextResponse.json({ error: "expires_at must be in the future" }, { status: 400 });
  }

  const { data, error: dbError } = await supabase
    .from("shares")
    .insert({
      [`${resourceType}_id`]: resourceId,
      shared_by_user_id: user.id,
      shared_with_user_id: parsed.data.shared_with_user_id,
      shared_with_email: parsed.data.shared_with_email,
      permission: parsed.data.permission,
      expires_at: parsed.data.expires_at,
    })
    .select()
    .single();

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ share: data }, { status: 201 });
}