import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const projectId = "demo-azal-training-needs-assessment";
const submissionId = "test-submission-001";
let testEnv;

const validSubmission = () => ({
  submissionId,
  surveyId: "azal-tna-2027",
  schemaVersion: 1,
  answers: { department: "nursing", priority: ["infection-control"] },
  clientCreatedAt: new Date().toISOString(),
  createdAt: serverTimestamp(),
});

before(async () => {
  const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: 8080, rules },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv?.cleanup();
});

test("anonymous participant can create a valid submission", async () => {
  const db = testEnv.authenticatedContext("participant-1", {
    firebase: { sign_in_provider: "anonymous" },
  }).firestore();

  await assertSucceeds(setDoc(doc(db, "trainingNeedSubmissions", submissionId), validSubmission()));
});

test("unauthenticated and non-anonymous users cannot create submissions", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const signedInDb = testEnv.authenticatedContext("google-user", {
    firebase: { sign_in_provider: "google.com" },
  }).firestore();

  await assertFails(setDoc(doc(guestDb, "trainingNeedSubmissions", submissionId), validSubmission()));
  await assertFails(setDoc(doc(signedInDb, "trainingNeedSubmissions", submissionId), validSubmission()));
});

test("participant cannot read submissions", async () => {
  const db = testEnv.authenticatedContext("participant-2", {
    firebase: { sign_in_provider: "anonymous" },
  }).firestore();

  await assertFails(getDoc(doc(db, "trainingNeedSubmissions", submissionId)));
  await assertFails(getDocs(collection(db, "trainingNeedSubmissions")));
});

test("participant cannot update or delete a submission", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "trainingNeedSubmissions", submissionId), {
      ...validSubmission(),
      createdAt: new Date(),
    });
  });

  const db = testEnv.authenticatedContext("participant-3", {
    firebase: { sign_in_provider: "anonymous" },
  }).firestore();

  await assertFails(updateDoc(doc(db, "trainingNeedSubmissions", submissionId), {
    "answers.department": "emergency",
  }));
  await assertFails(deleteDoc(doc(db, "trainingNeedSubmissions", submissionId)));
});

test("administrator with admin custom claim can read submissions", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "trainingNeedSubmissions", submissionId), {
      ...validSubmission(),
      createdAt: new Date(),
    });
  });

  const adminDb = testEnv.authenticatedContext("trusted-admin", { admin: true }).firestore();

  await assertSucceeds(getDoc(doc(adminDb, "trainingNeedSubmissions", submissionId)));
  await assertSucceeds(getDocs(collection(adminDb, "trainingNeedSubmissions")));
});

test("submission with missing required fields or mismatched document ID is rejected", async () => {
  const db = testEnv.authenticatedContext("participant-4", {
    firebase: { sign_in_provider: "anonymous" },
  }).firestore();

  const incomplete = { ...validSubmission() };
  delete incomplete.clientCreatedAt;

  await assertFails(setDoc(doc(db, "trainingNeedSubmissions", submissionId), incomplete));
  await assertFails(setDoc(doc(db, "trainingNeedSubmissions", "different-id"), validSubmission()));
});
