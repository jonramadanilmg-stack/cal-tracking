import firebaseConfig from '../firebase-applet-config.json';
import {
  fromFirestoreFields,
  toFirestoreFields,
  type FirestoreRestValue,
} from './firestoreCodec';

const FIRESTORE_PROJECT_ID = firebaseConfig.projectId;
const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId || '(default)';
const FIREBASE_WEB_API_KEY = firebaseConfig.apiKey;

function firestoreDocumentUrl(docPath: string): string {
  const cleanPath = docPath.replace(/^\/+/, '');
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIRESTORE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/${cleanPath}`;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email?: string }> {
  const trimmed = idToken.trim();
  if (!trimmed || trimmed.length > 16384 || trimmed.split('.').length !== 3) {
    throw new Error('Invalid authentication token.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        FIREBASE_WEB_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: trimmed }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Authentication check failed (${res.status}).`);
    }

    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      throw new Error('Unauthenticated user token.');
    }
    if (!user.emailVerified) {
      throw new Error('Verified Google account email is required.');
    }

    return { uid: user.localId, email: user.email };
  } catch (err) {
    clearTimeout(timer);
    throw err instanceof Error ? err : new Error('Failed to verify Firebase ID token.');
  }
}

export async function getFirestoreDocRest<T extends Record<string, unknown>>(
  docPath: string,
  idToken: string
): Promise<T | null> {
  const res = await fetch(firestoreDocumentUrl(docPath), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore GET ${docPath} failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const docJson = (await res.json()) as { fields?: Record<string, FirestoreRestValue> };
  return fromFirestoreFields(docJson.fields) as T;
}

export async function setFirestoreDocRest(
  docPath: string,
  data: Record<string, unknown>,
  idToken: string
): Promise<void> {
  const res = await fetch(firestoreDocumentUrl(docPath), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fields: toFirestoreFields(data),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore SET ${docPath} failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}

export async function patchFirestoreDocRest(
  docPath: string,
  updates: Record<string, unknown>,
  idToken: string
): Promise<void> {
  const keys = Object.keys(updates).filter((k) => updates[k] !== undefined);
  if (keys.length === 0) return;

  const params = new URLSearchParams();
  for (const key of keys) {
    params.append('updateMask.fieldPaths', key);
  }

  const res = await fetch(`${firestoreDocumentUrl(docPath)}?${params.toString()}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fields: toFirestoreFields(updates),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore PATCH ${docPath} failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}
