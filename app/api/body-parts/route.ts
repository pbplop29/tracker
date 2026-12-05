import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, exists, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { exerciseBodyParts, exercises, workoutDays, workoutExercises } from "@/db/schema";
import { buildBodyParts, weekEnd, weekStart } from "@/lib/body-parts";
import { currentUser, unauthorized } from "@/lib/auth/session";
import { bodyPartAssignSchema, dateStringSchema } from "@/lib/validation";

// Every body part with its assigned exercises, and whether one was logged in the week starting `weekStart`
// (the client sends its own local Monday, like `today` on the overview endpoint).
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorized();

  const param = dateStringSchema.safeParse(request.nextUrl.searchParams.get("weekStart"));
  const start = param.success ? weekStart(param.data) : weekStart(new Date().toISOString().slice(0, 10));

  // Same rule as the autofill list: an exercise whose every entry was deleted no longer counts.
  const isLogged = exists(
    db.select({ one: sql`1` }).from(workoutExercises).where(eq(workoutExercises.exerciseId, exercises.id))
  );
  const links = await db
    .select({ part: exerciseBodyParts.bodyPart, id: exercises.id, name: exercises.name })
    .from(exerciseBodyParts)
    .innerJoin(exercises, eq(exerciseBodyParts.exerciseId, exercises.id))
    .where(and(eq(exercises.userId, user.id), isLogged))
    .orderBy(asc(exercises.name));

  const thisWeek = await db
    .selectDistinct({ id: workoutExercises.exerciseId })
    .from(workoutExercises)
    .innerJoin(workoutDays, eq(workoutExercises.workoutDayId, workoutDays.id))
    .where(and(eq(workoutDays.userId, user.id), gte(workoutDays.date, start), lte(workoutDays.date, weekEnd(start))));

  return NextResponse.json(buildBodyParts(links, new Set(thisWeek.map((r) => r.id))));
}

// Replaces the exercises assigned to one body part.
export async function PUT(request: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorized();

  const parsed = bodyPartAssignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { part } = parsed.data;
  const ids = [...new Set(parsed.data.exerciseIds)];

  // Only this user's own exercises can be assigned.
  const owned = ids.length
    ? await db.select({ id: exercises.id }).from(exercises).where(and(eq(exercises.userId, user.id), inArray(exercises.id, ids)))
    : [];
  if (owned.length !== ids.length) return NextResponse.json({ error: "Unknown exercise" }, { status: 400 });

  const mine = db.select({ id: exercises.id }).from(exercises).where(eq(exercises.userId, user.id));
  const clear = db
    .delete(exerciseBodyParts)
    .where(and(eq(exerciseBodyParts.bodyPart, part), inArray(exerciseBodyParts.exerciseId, mine)));
  // One batch = one transaction, so a failed insert can't leave the part emptied.
  if (ids.length) {
    await db.batch([clear, db.insert(exerciseBodyParts).values(ids.map((exerciseId) => ({ exerciseId, bodyPart: part })))]);
  } else {
    await clear;
  }
  return NextResponse.json({ ok: true });
}
