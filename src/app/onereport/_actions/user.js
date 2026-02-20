"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function getUserPersona() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { persona: true },
    });
    return { data: user?.persona };
  } catch (error) {
    console.error("Error fetching persona:", error);
    return { error: "Failed to fetch persona" };
  }
}

export async function updateUserPersona(persona) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const user = await prisma.user.update({
      where: { id: userId },
      data: { persona },
    });
    revalidatePath("/");
    return { data: user.persona };
  } catch (error) {
    console.error("Error updating persona:", error);
    return { error: "Failed to update persona" };
  }
}
