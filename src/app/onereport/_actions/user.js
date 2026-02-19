"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getUserPersona(userId) {
  try {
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

export async function updateUserPersona(userId, persona) {
  try {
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
