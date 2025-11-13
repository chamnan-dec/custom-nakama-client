'use server'

import { NextResponse } from "next/server";
import { Client } from "@heroiclabs/nakama-js";

export async function POST(request: Request) {
  try {
    const { username } = await request.json();
    const client = new Client("defaultkey", process.env.NAKAMA_HOST ?? "127.0.0.1", "7350", false);
    const deviceId = "web-" + Math.random().toString(36).substring(2, 8);
    const session = await client.authenticateDevice(deviceId, true);

    await client.updateAccount(session, { username });

    return NextResponse.json({ token: session.token });
  } catch (err: unknown) {
    console.error("Auth error:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}