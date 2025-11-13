'use client';

import { useEffect, useState } from "react";
import { Client, Socket, Session, ChannelMessage } from "@heroiclabs/nakama-js";
import { motion } from "framer-motion";

export default function NakamaGlobalChat() {
  const [client] = useState(() => new Client("", process.env.NEXT_PUBLIC_NAKAMA_HOST || "localhost", "7350", false));
  const [session, setSession] = useState<Session | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<{ sender: string; text: string; time?: string }[]>([]);
  const [text, setText] = useState("");
  const [username, setUsername] = useState("");
  const [channelId, setChannelId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  async function connectChat() {
    if (!username.trim()) return alert("กรุณาใส่ชื่อก่อนเข้าสนทนา");

    // 🔐 เรียก API ฝั่ง Server เพื่อขอ JWT token
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });
    const data = await res.json();
    if (!data.token) return alert("เชื่อมต่อไม่สำเร็จ");

    const s = Session.restore(data.token);
    setSession(s);

    const sk = client.createSocket(false, false);
    await sk.connect(s, true);
    setSocket(sk);
    setConnected(true);

    console.log("✅ Connected as", username);

    const channel = await sk.joinChat("global-room", 1, true, false);
    setChannelId(channel.id);

    // ✅ ดึงข้อความเก่า
    const history = await client.listChannelMessages(s, channel.id, 50);
    const formatted = history.messages.map((m: ChannelMessage) => ({
      sender: m.content.username || "Anonymous",
      text: m.content.text,
      time: new Date(m.create_time).toLocaleTimeString(),
    }));
    setMessages(formatted);

    // ✅ ฟังข้อความใหม่
    sk.onchannelmessage = (m) => {
      setMessages((prev) => [
        ...prev,
        { sender: m.content.username, text: m.content.text, time: new Date().toLocaleTimeString() },
      ]);
    };
  }

  async function sendMessage() {
    if (!socket || !channelId || text.trim() === "") return;
    await socket.writeChatMessage(channelId, { text, username });
    setText("");
  }

  // 🎨 UI
  if (!connected) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white shadow-lg rounded-2xl p-6 w-full max-w-sm"
        >
          <h1 className="text-xl font-bold mb-4 text-center">💬 Nakama Chat</h1>
          <input
            type="text"
            placeholder="ตั้งชื่อของคุณ..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 mb-4"
          />
          <button
            onClick={connectChat}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
          >
            เข้าสู่ห้องแชท
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white shadow-xl rounded-2xl w-full max-w-md p-4"
      >
        <h1 className="text-xl font-bold mb-3 text-center">💬 Global Chat</h1>
        <p className="text-center text-gray-500 mb-2">คุณคือ: <b>{username}</b></p>

        <div className="h-80 overflow-y-auto border rounded-lg p-2 bg-gray-50 mb-3">
          {messages.map((m, i) => (
            <div key={i} className="p-2">
              <div className="flex justify-between">
                <span className="font-semibold text-blue-600">{m.sender}</span>
                <span className="text-xs text-gray-400">{m.time}</span>
              </div>
              <div className="pl-2">{m.text}</div>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="พิมพ์ข้อความ..."
            className="flex-1 border rounded-lg px-3 py-2"
          />
          <button
            onClick={sendMessage}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            ส่ง
          </button>
        </div>
      </motion.div>
    </div>
  );
}