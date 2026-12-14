/** The day chat. The rules decide who may post, when, and how long a message may be. */
import {
  equalTo,
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  serverTimestamp,
  set,
  type Query,
  type Unsubscribe,
} from "firebase/database";
import { CHAT_HISTORY_SIZE } from "@/game/constants";
import type { ChatKind, ChatMessage } from "@/game/types";
import { parseChat } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

type Author = Readonly<{ uid: string; name: string }>;

function record({ uid, name }: Author, text: string, kind: ChatKind) {
  return { uid, name, text, kind, ts: serverTimestamp() };
}

export function sendMessage(code: string, author: Author, text: string): Promise<void> {
  return set(push(roomRef(code, "chat")), record(author, text, "player"));
}

/** One per player per game: the key is fixed and the rules refuse to overwrite it. */
export function sendLastWords(code: string, author: Author, text: string): Promise<void> {
  return set(roomRef(code, `chat/lw-${author.uid}`), record(author, text, "lastwords"));
}

function listen(
  source: Query,
  onChange: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(source, (snapshot) => onChange(parseChat(snapshot.val())), onError);
}

export function subscribeChat(
  code: string,
  onChange: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const recent = query(roomRef(code, "chat"), orderByChild("ts"), limitToLast(CHAT_HISTORY_SIZE));
  return listen(recent, onChange, onError);
}

export function subscribeLastWords(
  code: string,
  onChange: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const farewells = query(roomRef(code, "chat"), orderByChild("kind"), equalTo("lastwords"));
  return listen(farewells, onChange, onError);
}
