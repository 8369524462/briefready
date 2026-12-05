import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');

describe('Firestore security rules invariants', () => {
  const source = fs.existsSync(rulesPath)
    ? fs.readFileSync(rulesPath, 'utf8')
    : fs.readFileSync(draftPath, 'utf8');

  it('enforces rules_version 2 and default-deny catch-all', () => {
    expect(source).toContain("rules_version = '2';");
    expect(source).toContain('match /{document=**}');
    expect(source).toContain('allow read, write: if false;');
  });

  it('protects users, userSettings, and projects collections with strict ownership and schema helpers', () => {
    expect(source).toContain('match /users/{userId}');
    expect(source).toContain('match /userSettings/{userId}');
    expect(source).toContain('match /projects/{projectId}');
    expect(source).toContain('isValidUser(');
    expect(source).toContain('isValidUserSettings(');
    expect(source).toContain('isValidProject(');
  });

  it('enforces immutable originalRequest, userId, and createdAt fields on project updates', () => {
    expect(source).toContain('incoming().userId == existing().userId');
    expect(source).toContain('incoming().originalRequest == existing().originalRequest');
    expect(source).toContain('incoming().createdAt == existing().createdAt');
    expect(source).toContain('incoming().updatedAt == request.time');
  });

  it('prevents list scraping on users/userSettings and enforces owner check on project lists', () => {
    expect(source).toContain('allow list: if false;');
    expect(source).toContain('allow list: if isSignedIn() && existing().userId == request.auth.uid;');
  });
});
