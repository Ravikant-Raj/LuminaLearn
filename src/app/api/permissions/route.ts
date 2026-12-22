import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import {
  permissionGrantSchema,
  permissionResourceTypeSchema,
  uuidSchema,
} from "@/lib/validators/schemas";

const RESOURCE_TABLES = {
  note: "notes",
  drawing: "drawings",
  resource: "resources",
  subject: "subjects",
  topic: "topics",
} as const;

type ResourceType = keyof typeof RESOURCE_TABLES;

async function canManageAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  resourceType: ResourceType,
  resourceId: string
) {
  const { data: resource } = await supabase
    .from(RESOURCE_TABLES[resourceType])
    .select("id, user_id")
    .eq("id", resourceId)
    .maybeSingle();

  if (!resource) return { exists: false, allowed: false };

  if (resource.user_id === userId) return { exists: true, allowed: true };

  const { data: grant } = await supabase
    .from("permissions")
    .select("role")
    .eq("user_id", userId)
    .eq("resource_type", resourceType)
    .eq("resource_id", resourceId)
    .is("revoked_at", null)
    .maybeSingle();

  return { exists: true, allowed: grant?.role === "admin" || grant?.role === "editor" };
}

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const params = new URL(request.url).searchParams;
  const resourceType = params.get("resource_type") ?? "";
  const resourceId = params.get("resource_id") ?? "";

  if (!permissionResourceTypeSchema.safeParse(resourceType).success) {
    return NextResponse.json({ error: "Invalid resource_type" }, { status: 400 });
  }
  if (!uuidSchema.safeParse(resourceId).success) {
    return NextResponse.json({ error: "Invalid resource_id" }, { status: 400 });
  }

  const access = await canManageAccess(
    supabase,
    user.id,
    resourceType as ResourceType,
    resourceId
  );
  if (!access.exists) return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  if (!access.allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data: permissions, error: dbError } = await supabase
    .from("permissions")
    .select("id, user_id, resource_type, resource_id, role, granted_by_user_id, granted_at, revoked_at")
    .eq("resource_type", resourceType)
    .eq("resource_id", resourceId)
    .is("revoked_at", null)
    .order("granted_at", { ascending: false });

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ permissions: permissions ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, permissionGrantSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { user_id: targetUser, resource_type: resourceType, resource_id: resourceId, role } =
    parsed.data;

  if (targetUser === user.id) {
    return NextResponse.json({ error: "Cannot grant a permission to yourself" }, { status: 400 });
  }

  const access = await canManageAccess(supabase, user.id, resourceType, resourceId);
  if (!access.exists) return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  if (!access.allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error: dbError } = await supabase
    .from("permissions")
    .upsert(
      {
        user_id: targetUser,
        resource_type: resourceType,
        resource_id: resourceId,
        role,
        granted_by_user_id: user.id,
        revoked_at: null,
      },
      { onConflict: "user_id,resource_type,resource_id" }
    )
    .select()
    .single();

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ permission: data }, { status: 201 });
}