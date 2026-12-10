import { ref, type DatabaseReference } from "firebase/database";
import { getFirebase } from "@/firebase";

export function roomRef(code: string, path?: string): DatabaseReference {
  return ref(getFirebase().db, path === undefined ? `rooms/${code}` : `rooms/${code}/${path}`);
}
